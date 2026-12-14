import type { NextFunction, Request, Response } from "express";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "@platform/shared-validation";
import { env, getFrontendUrl } from "../config/env.js";
import { logger } from "../config/logger.js";
import { isGoogleOAuthConfigured, passport } from "../config/passport.js";
import { UserModel } from "../models/User.js";
import {
  AUTH_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  consumeOAuthNonce,
  createOAuthStatePair,
  generateResetToken,
  getAuthCookieOptions,
  getOAuthStateCookieOptions,
  hashPassword,
  hashResetToken,
  signAuthToken,
  verifyOAuthStatePair,
  verifyPassword,
} from "../services/authService.js";
import { toUserDto } from "../services/serializer.js";
import type { AuthenticatedUser } from "../types/express.js";
import { AppError } from "../utils/AppError.js";

function hasGoogleStrategyRegistered(): boolean {
  const internalPassport = passport as unknown as {
    _strategy?: (name: string) => unknown;
  };
  return Boolean(internalPassport._strategy?.("google")) || isGoogleOAuthConfigured();
}

function clearOAuthStateCookie(res: Response): void {
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, {
    ...getOAuthStateCookieOptions(),
    maxAge: undefined,
  });
}

function redirectWithOAuthError(res: Response, errorCode: string): void {
  clearOAuthStateCookie(res);
  const frontendUrl = getFrontendUrl(env);
  res.redirect(302, `${frontendUrl}/login?oauthError=${encodeURIComponent(errorCode)}`);
}

function mapOAuthErrorToCode(err: unknown): string {
  if (err instanceof AppError) {
    switch (err.code) {
      case "PROVIDER_CONFLICT":
        return "provider_conflict";
      case "GOOGLE_EMAIL_UNVERIFIED":
        return "email_unverified";
      case "GOOGLE_EMAIL_MISSING":
        return "email_missing";
      case "INVALID_OAUTH_STATE":
        return "invalid_oauth_state";
      case "DATABASE_UNAVAILABLE":
        return "database_unavailable";
      default:
        return "oauth_failed";
    }
  }
  return "oauth_failed";
}

export function authProvidersStatus(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    providers: {
      local: true,
      google: hasGoogleStrategyRegistered(),
    },
  });
}

export function googleAuthStart(req: Request, res: Response, next: NextFunction): void {
  if (!hasGoogleStrategyRegistered()) {
    redirectWithOAuthError(res, "oauth_not_configured");
    return;
  }

  const { state, stateCookieToken } = createOAuthStatePair(req.query.redirectTo);
  res.cookie(OAUTH_STATE_COOKIE_NAME, stateCookieToken, getOAuthStateCookieOptions());

  const authenticator = passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
    state,
    prompt: "select_account",
  } as Record<string, unknown>);

  authenticator(req, res, next);
}

export async function googleAuthCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (typeof req.query.error === "string" && req.query.error.length > 0) {
    const mapped =
      req.query.error === "access_denied" ? "oauth_cancelled" : "oauth_provider_error";
    redirectWithOAuthError(res, mapped);
    return;
  }

  if (!hasGoogleStrategyRegistered()) {
    redirectWithOAuthError(res, "oauth_not_configured");
    return;
  }

  let redirectTo = "/dashboard";
  try {
    const verifiedState = verifyOAuthStatePair(
      req.query.state,
      req.cookies?.[OAUTH_STATE_COOKIE_NAME]
    );
    clearOAuthStateCookie(res);
    await consumeOAuthNonce(verifiedState.nonce);
    redirectTo = verifiedState.redirectTo;
  } catch (err) {
    logger.warn({ err: (err as Error).message }, "Google OAuth state verification failed");
    redirectWithOAuthError(res, "invalid_oauth_state");
    return;
  }

  const authenticator = passport.authenticate(
    "google",
    { session: false },
    (err: unknown, user?: AuthenticatedUser | false | null) => {
      if (err) {
        logger.warn(
          { err: err instanceof Error ? err.message : "Unknown OAuth error" },
          "Google OAuth callback failed"
        );
        redirectWithOAuthError(res, mapOAuthErrorToCode(err));
        return;
      }

      if (!user) {
        redirectWithOAuthError(res, "oauth_cancelled");
        return;
      }

      const token = signAuthToken({
        id: user.id,
        email: user.email,
        role: user.role,
        provider: user.provider ?? "google",
      });

      res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
      const frontendUrl = getFrontendUrl(env);
      res.redirect(302, `${frontendUrl}${redirectTo}`);
    }
  );

  authenticator(req, res, next);
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as RegisterInput;
    const existing = await UserModel.findOne({ email: body.email });
    if (existing) {
      throw new AppError(409, "EMAIL_EXISTS", "An account with this email already exists");
    }

    const passwordHash = await hashPassword(body.password);
    const user = await UserModel.create({
      name: body.name,
      email: body.email,
      passwordHash,
      provider: "local",
      providers: ["local"],
      emailVerified: false,
      credits: env.DEFAULT_USER_CREDITS,
    });

    const token = signAuthToken({
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      provider: user.provider,
    });

    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    res.status(201).json({
      success: true,
      user: toUserDto(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as LoginInput;
    const user = await UserModel.findOne({ email: body.email }).select("+passwordHash");
    if (!user) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }

    if (!user.passwordHash) {
      throw new AppError(
        401,
        "USE_GOOGLE_SIGNIN",
        "This account uses Google Sign-In. Please click Continue with Google."
      );
    }

    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }

    const token = signAuthToken({
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      provider: user.provider,
    });

    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    res.status(200).json({
      success: true,
      user: toUserDto(user),
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    ...getAuthCookieOptions(),
    maxAge: undefined,
  });
  clearOAuthStateCookie(res);
  res.status(200).json({ success: true });
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }
    const user = req.authUser ?? (await UserModel.findById(req.user.id));
    if (!user) {
      throw new AppError(401, "USER_NOT_FOUND", "Authenticated user no longer exists");
    }
    res.status(200).json({
      success: true,
      user: toUserDto(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as ForgotPasswordInput;
    const user = await UserModel.findOne({ email: body.email }).select("+passwordHash");

    if (!user || (!user.passwordHash && user.provider === "google")) {
      res.status(200).json({
        success: true,
        message: "If an account exists for that email, reset instructions have been issued.",
      });
      return;
    }

    const { rawToken, tokenHash } = generateResetToken();
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    logger.info({ userId: user._id.toString() }, "Password reset token generated");

    res.status(200).json({
      success: true,
      message: "Password reset instructions generated.",
      ...(env.NODE_ENV === "development" ? { devResetToken: rawToken } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as ResetPasswordInput;
    const tokenHash = hashResetToken(body.token);

    const user = await UserModel.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    }).select("+resetPasswordTokenHash +resetPasswordExpiresAt");

    if (!user) {
      throw new AppError(400, "INVALID_RESET_TOKEN", "Reset token is invalid or has expired");
    }

    user.passwordHash = await hashPassword(body.password);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully. You may now sign in.",
    });
  } catch (err) {
    next(err);
  }
}
