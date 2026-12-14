import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { CookieOptions } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import type { Redis } from "ioredis";
import { isDatabaseConnected } from "../config/db.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { createRedisConnection } from "../config/redis.js";
import { UserModel, type IUser } from "../models/User.js";
import type { AuthenticatedUser } from "../types/express.js";
import { AppError } from "../utils/AppError.js";

export const AUTH_COOKIE_NAME = "meshforge_token";
export const OAUTH_STATE_COOKIE_NAME = "meshforge_oauth_state";

const ALLOWED_REDIRECT_PATTERN = /^\/(?!\/|\\)[^\s]*$/;

let oauthNonceRedis: Redis | null = null;
if (env.NODE_ENV !== "test") {
  oauthNonceRedis = createRedisConnection();
  oauthNonceRedis.connect().catch(() => {
    logger.debug("Redis unavailable for OAuth nonce replay cache; relying on signed state cookies");
  });
}

export interface VerifiedGoogleProfile {
  googleId: string;
  email: string;
  name: string;
  avatar: string | null;
  emailVerified: boolean;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAuthToken(user: AuthenticatedUser): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      provider: user.provider ?? "local",
    },
    env.JWT_SECRET,
    options
  );
}

export function verifyAuthToken(token: string): AuthenticatedUser {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as {
      sub?: string;
      email?: string;
      role?: "user" | "admin";
      provider?: "local" | "google";
    };
    if (!decoded.sub || !decoded.email) {
      throw new AppError(401, "INVALID_TOKEN", "Invalid authentication token payload");
    }
    return {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role ?? "user",
      provider: decoded.provider ?? "local",
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError(401, "TOKEN_EXPIRED", "Your session has expired. Please sign in again.");
    }
    throw new AppError(401, "INVALID_TOKEN", "Session expired or invalid");
  }
}

export function getAuthCookieOptions(): CookieOptions {
  const sameSite = env.COOKIE_SAME_SITE;
  const secure = sameSite === "none" ? true : env.COOKIE_SECURE;
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function getOAuthStateCookieOptions(): CookieOptions {
  const sameSite = env.COOKIE_SAME_SITE === "none" ? "none" : "lax";
  const secure = sameSite === "none" ? true : env.COOKIE_SECURE;
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/api/auth/google",
    maxAge: 10 * 60 * 1000,
  };
}

export function sanitizeRedirectPath(rawPath?: unknown, fallback = "/dashboard"): string {
  if (typeof rawPath !== "string") return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.length > 512) return fallback;
  if (trimmed.includes("://") || trimmed.includes("@") || trimmed.includes("\\")) {
    return fallback;
  }
  if (!ALLOWED_REDIRECT_PATTERN.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export function createOAuthStatePair(redirectTo?: unknown): {
  state: string;
  stateCookieToken: string;
} {
  const nonce = crypto.randomBytes(32).toString("hex");
  const safeRedirect = sanitizeRedirectPath(redirectTo, "/dashboard");
  const stateCookieToken = jwt.sign(
    {
      purpose: "google_oauth_state",
      nonce,
      redirectTo: safeRedirect,
    },
    env.JWT_SECRET,
    { expiresIn: "10m" }
  );
  return { state: nonce, stateCookieToken };
}

export function verifyOAuthStatePair(
  queryState: unknown,
  stateCookieToken: unknown
): { nonce: string; redirectTo: string } {
  if (typeof queryState !== "string" || queryState.length < 32 || typeof stateCookieToken !== "string") {
    throw new AppError(403, "INVALID_OAUTH_STATE", "Missing or invalid OAuth state parameter");
  }

  let decoded: { purpose?: string; nonce?: string; redirectTo?: string };
  try {
    decoded = jwt.verify(stateCookieToken, env.JWT_SECRET) as {
      purpose?: string;
      nonce?: string;
      redirectTo?: string;
    };
  } catch {
    throw new AppError(403, "INVALID_OAUTH_STATE", "OAuth authentication state expired or invalid");
  }

  if (decoded.purpose !== "google_oauth_state" || typeof decoded.nonce !== "string") {
    throw new AppError(403, "INVALID_OAUTH_STATE", "OAuth state verification failed");
  }

  const expectedBuf = Buffer.from(decoded.nonce, "utf8");
  const receivedBuf = Buffer.from(queryState, "utf8");
  if (expectedBuf.length !== receivedBuf.length || !crypto.timingSafeEqual(expectedBuf, receivedBuf)) {
    throw new AppError(403, "INVALID_OAUTH_STATE", "OAuth state mismatch detected");
  }

  return {
    nonce: decoded.nonce,
    redirectTo: sanitizeRedirectPath(decoded.redirectTo, "/dashboard"),
  };
}

export async function consumeOAuthNonce(nonce: string): Promise<void> {
  if (!oauthNonceRedis || oauthNonceRedis.status !== "ready") {
    return;
  }

  const key = `oauth:nonce:${crypto.createHash("sha256").update(nonce).digest("hex")}`;
  try {
    const acquired = await oauthNonceRedis.set(key, "1", "EX", 600, "NX");
    if (acquired !== "OK") {
      throw new AppError(403, "INVALID_OAUTH_STATE", "OAuth state token has already been used");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.debug({ err }, "Failed Redis OAuth nonce replay check; falling back to cookie verification");
  }
}

export async function findOrCreateGoogleUser(
  googleProfile: VerifiedGoogleProfile
): Promise<IUser> {
  if (!isDatabaseConnected()) {
    throw new AppError(
      503,
      "DATABASE_UNAVAILABLE",
      "Database service is currently unavailable. Please try again shortly."
    );
  }

  if (!googleProfile.emailVerified) {
    throw new AppError(403, "GOOGLE_EMAIL_UNVERIFIED", "Google email address is not verified");
  }

  const normalizedEmail = googleProfile.email.trim().toLowerCase();

  try {
    const existingByGoogleId = await UserModel.findOne({ googleId: googleProfile.googleId });
    if (existingByGoogleId) {
      let dirty = false;
      if (!existingByGoogleId.avatar && googleProfile.avatar) {
        existingByGoogleId.avatar = googleProfile.avatar;
        dirty = true;
      }
      if (!existingByGoogleId.emailVerified) {
        existingByGoogleId.emailVerified = true;
        dirty = true;
      }
      if (!Array.isArray(existingByGoogleId.providers) || !existingByGoogleId.providers.includes("google")) {
        existingByGoogleId.providers = Array.from(
          new Set([...(existingByGoogleId.providers ?? []), "google"])
        );
        dirty = true;
      }
      if (dirty) {
        await existingByGoogleId.save();
      }
      return existingByGoogleId;
    }

    const existingByEmail = await UserModel.findOne({ email: normalizedEmail });
    if (existingByEmail) {
      // Prevent pre-hijacking/account takeover across unlinked local password accounts
      if (
        existingByEmail.provider !== "google" ||
        (existingByEmail.googleId && existingByEmail.googleId !== googleProfile.googleId)
      ) {
        throw new AppError(
          409,
          "PROVIDER_CONFLICT",
          "An account with this email already exists using a different sign-in method."
        );
      }

      existingByEmail.googleId = googleProfile.googleId;
      existingByEmail.emailVerified = true;
      if (!existingByEmail.avatar && googleProfile.avatar) {
        existingByEmail.avatar = googleProfile.avatar;
      }
      if (!Array.isArray(existingByEmail.providers) || !existingByEmail.providers.includes("google")) {
        existingByEmail.providers = Array.from(
          new Set([...(existingByEmail.providers ?? []), "google"])
        );
      }
      await existingByEmail.save();
      return existingByEmail;
    }

    return await UserModel.create({
      name: googleProfile.name,
      email: normalizedEmail,
      googleId: googleProfile.googleId,
      avatar: googleProfile.avatar,
      provider: "google",
      providers: ["google"],
      emailVerified: true,
      credits: env.DEFAULT_USER_CREDITS,
    });
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    const mongoErr = err as { code?: number; name?: string };
    if (mongoErr?.code === 11000) {
      const raceUser = await UserModel.findOne({ googleId: googleProfile.googleId });
      if (raceUser) return raceUser;
      throw new AppError(
        409,
        "PROVIDER_CONFLICT",
        "An account with this email already exists using a different sign-in method."
      );
    }
    if (mongoErr?.name === "MongooseError" || mongoErr?.name === "MongoNetworkError") {
      throw new AppError(
        503,
        "DATABASE_UNAVAILABLE",
        "Database error while authenticating Google user"
      );
    }
    throw err;
  }
}

export function generateResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = hashResetToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
