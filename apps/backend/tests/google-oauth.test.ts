import jwt from "jsonwebtoken";
import passport from "passport";
import type { Profile } from "passport-google-oauth20";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import * as dbConfig from "../src/config/db.js";
import { env } from "../src/config/env.js";
import { extractVerifiedGoogleProfile } from "../src/config/passport.js";
import { UserModel, type IUser } from "../src/models/User.js";
import {
  AUTH_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  createOAuthStatePair,
  findOrCreateGoogleUser,
  sanitizeRedirectPath,
  signAuthToken,
  verifyOAuthStatePair,
} from "../src/services/authService.js";
import type { AuthenticatedUser } from "../src/types/express.js";

function makeFakeGoogleProfile(overrides?: Partial<Profile>): Profile {
  return {
    id: "google-sub-1234567890",
    displayName: "Ada Lovelace",
    name: { familyName: "Lovelace", givenName: "Ada" },
    emails: [{ value: "ada@example.com", verified: true }],
    photos: [{ value: "https://lh3.googleusercontent.com/a/ada-avatar" }],
    provider: "google",
    profileUrl: "https://plus.google.com/123",
    _raw: "{}",
    _json: {
      iss: "https://accounts.google.com",
      aud: "test-client-id",
      sub: "google-sub-1234567890",
      email: "ada@example.com",
      email_verified: true,
      name: "Ada Lovelace",
      picture: "https://lh3.googleusercontent.com/a/ada-avatar",
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    ...overrides,
  } as Profile;
}

function makeFakeUserDoc(overrides: Partial<IUser> = {}): IUser {
  const doc: Record<string, unknown> = {
    _id: "67a1b2c3d4e5f60718293a4b",
    name: "Ada Lovelace",
    email: "ada@example.com",
    passwordHash: null,
    googleId: "google-sub-1234567890",
    avatar: "https://lh3.googleusercontent.com/a/ada-avatar",
    provider: "google",
    providers: ["google"],
    emailVerified: true,
    credits: 100,
    role: "user",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    save: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  return doc as unknown as IUser;
}

describe("Google OAuth 2.0, JWT cookies, CSRF, and protected routes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    passport.unuse("google");
  });

  it("extracts verified Google profile and rejects missing or unverified email", () => {
    const valid = extractVerifiedGoogleProfile(makeFakeGoogleProfile());
    expect(valid).toEqual({
      googleId: "google-sub-1234567890",
      email: "ada@example.com",
      name: "Ada Lovelace",
      avatar: "https://lh3.googleusercontent.com/a/ada-avatar",
      emailVerified: true,
    });

    expect(() =>
      extractVerifiedGoogleProfile(
        makeFakeGoogleProfile({
          emails: [],
          _json: {
            iss: "https://accounts.google.com",
            aud: "test-client",
            sub: "google-sub-1234567890",
            iat: 1,
            exp: 2,
          },
        })
      )
    ).toThrow(/did not return an email/i);

    expect(() =>
      extractVerifiedGoogleProfile(
        makeFakeGoogleProfile({
          emails: [{ value: "unverified@example.com", verified: false }],
          _json: {
            iss: "https://accounts.google.com",
            aud: "test-client",
            sub: "google-sub-1234567890",
            email: "unverified@example.com",
            email_verified: false,
            iat: 1,
            exp: 2,
          },
        })
      )
    ).toThrow(/verify your Google email/i);
  });

  it("validates OAuth state tokens and prevents open redirects", () => {
    expect(sanitizeRedirectPath("/workspace")).toBe("/workspace");
    expect(sanitizeRedirectPath("/dashboard?tab=models")).toBe("/dashboard?tab=models");
    expect(sanitizeRedirectPath("https://evil.example/phish")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("javascript:alert(1)")).toBe("/dashboard");

    const { state, stateCookieToken } = createOAuthStatePair("/workspace");
    const verified = verifyOAuthStatePair(state, stateCookieToken);
    expect(verified.redirectTo).toBe("/workspace");

    expect(() => verifyOAuthStatePair("wrong-state-value-1234567890123456", stateCookieToken)).toThrow(
      /mismatch/i
    );
    expect(() => verifyOAuthStatePair(undefined, stateCookieToken)).toThrow(/Missing or invalid/i);
  });

  it("creates new Google user, reuses existing Google user without duplicates, and blocks local account takeover", async () => {
    vi.spyOn(dbConfig, "isDatabaseConnected").mockReturnValue(true);

    // 1. New user registration
    const findOneMock = vi
      .spyOn(UserModel, "findOne")
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    const createdDoc = makeFakeUserDoc();
    const createMock = vi.spyOn(UserModel, "create").mockResolvedValueOnce(createdDoc as never);

    const newUser = await findOrCreateGoogleUser({
      googleId: "google-sub-new",
      email: "newuser@example.com",
      name: "New User",
      avatar: "https://lh3.googleusercontent.com/a/new",
      emailVerified: true,
    });
    expect(findOneMock).toHaveBeenCalledTimes(2);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(newUser.provider).toBe("google");

    // 2. Existing Google user login -> returns existing record without calling UserModel.create
    const existingGoogleUser = makeFakeUserDoc();
    vi.spyOn(UserModel, "findOne").mockResolvedValueOnce(existingGoogleUser);
    const returningUser = await findOrCreateGoogleUser({
      googleId: "google-sub-1234567890",
      email: "ada@example.com",
      name: "Ada Lovelace",
      avatar: "https://lh3.googleusercontent.com/a/ada-avatar",
      emailVerified: true,
    });
    expect(returningUser._id).toBe(existingGoogleUser._id);
    expect(createMock).toHaveBeenCalledTimes(1);

    // 3. Existing local account with different provider -> conflict error prevents takeover
    const localUser = makeFakeUserDoc({
      provider: "local",
      providers: ["local"],
      googleId: undefined,
    });
    vi.spyOn(UserModel, "findOne")
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(localUser);

    await expect(
      findOrCreateGoogleUser({
        googleId: "google-sub-attacker",
        email: "ada@example.com",
        name: "Ada Lovelace",
        avatar: null,
        emailVerified: true,
      })
    ).rejects.toThrow(/already exists using a different sign-in method/i);
  });

  it("handles complete GET /api/auth/google and /api/auth/google/callback flow with HTTP-only JWT cookie", async () => {
    const authUser: AuthenticatedUser = {
      id: "67a1b2c3d4e5f60718293a4b",
      email: "ada@example.com",
      role: "user",
      provider: "google",
    };

    const mockStrategy = {
      name: "google",
      authenticate(
        this: { redirect: (url: string) => void; success: (user: AuthenticatedUser) => void },
        req: { query: Record<string, unknown> },
        options: { state?: string }
      ) {
        if (req.query.code === "valid-auth-code") {
          this.success(authUser);
          return;
        }
        this.redirect(
          `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&state=${encodeURIComponent(
            options.state ?? ""
          )}`
        );
      },
    };
    passport.use("google", mockStrategy as unknown as passport.Strategy);

    const app = createApp();

    // Step 1: Initiate OAuth -> sets httpOnly state cookie and redirects to Google with matching state
    const startRes = await request(app).get("/api/auth/google?redirectTo=/dashboard");
    expect(startRes.status).toBe(302);
    const location = startRes.headers.location as string;
    expect(location).toContain("https://accounts.google.com/o/oauth2/v2/auth");
    const stateParam = new URL(location).searchParams.get("state");
    expect(stateParam).toBeTruthy();

    const startCookies = (startRes.headers["set-cookie"] ?? []) as string[];
    const stateCookie = startCookies.find((c) => c.startsWith(`${OAUTH_STATE_COOKIE_NAME}=`));
    expect(stateCookie).toBeTruthy();
    expect(stateCookie).toContain("HttpOnly");

    // Step 2: Tampered state on callback -> redirects cleanly with invalid_oauth_state and no auth cookie
    const badStateRes = await request(app)
      .get("/api/auth/google/callback?code=valid-auth-code&state=tampered-state")
      .set("Cookie", [stateCookie!]);
    expect(badStateRes.status).toBe(302);
    expect(badStateRes.headers.location).toContain("/login?oauthError=invalid_oauth_state");

    // Step 3: User cancels on Google consent screen -> redirects cleanly with oauth_cancelled
    const cancelRes = await request(app)
      .get("/api/auth/google/callback?error=access_denied")
      .set("Cookie", [stateCookie!]);
    expect(cancelRes.status).toBe(302);
    expect(cancelRes.headers.location).toContain("/login?oauthError=oauth_cancelled");

    // Step 4: Valid callback -> sets HTTP-only meshforge_token JWT cookie and redirects to /dashboard
    const callbackRes = await request(app)
      .get(`/api/auth/google/callback?code=valid-auth-code&state=${encodeURIComponent(stateParam!)}`)
      .set("Cookie", [stateCookie!]);
    expect(callbackRes.status).toBe(302);
    expect(callbackRes.headers.location).toBe("http://localhost:3000/dashboard");

    const callbackCookies = (callbackRes.headers["set-cookie"] ?? []) as string[];
    const authCookie = callbackCookies.find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`));
    expect(authCookie).toBeTruthy();
    expect(authCookie).toContain("HttpOnly");

    // Step 5: /api/auth/me reads HTTP-only cookie, verifies JWT, loads MongoDB user, returns safe UserDto
    vi.spyOn(dbConfig, "isDatabaseConnected").mockReturnValue(true);
    vi.spyOn(UserModel, "findById").mockResolvedValueOnce(makeFakeUserDoc());

    const meRes = await request(app).get("/api/auth/me").set("Cookie", [authCookie!]);
    expect(meRes.status).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.user.email).toBe("ada@example.com");
    expect(meRes.body.user.provider).toBe("google");
    expect(meRes.body.user.passwordHash).toBeUndefined();

    // Step 6: Logout clears authentication cookie
    const logoutRes = await request(app).post("/api/auth/logout").set("Cookie", [authCookie!]);
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers["set-cookie"]?.[0]).toContain(`${AUTH_COOKIE_NAME}=;`);
  });

  it("rejects expired JWTs, missing MongoDB users, cross-site origins, and enforces CORS credentials", async () => {
    const app = createApp();

    // Expired JWT -> 401 TOKEN_EXPIRED
    const expiredToken = jwt.sign(
      { sub: "67a1b2c3d4e5f60718293a4b", email: "ada@example.com", role: "user" },
      env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get("/api/auth/me")
      .set("Cookie", [`${AUTH_COOKIE_NAME}=${expiredToken}`]);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe("TOKEN_EXPIRED");

    // Deleted MongoDB user -> 401 USER_NOT_FOUND
    const validToken = signAuthToken({
      id: "67a1b2c3d4e5f60718293a4b",
      email: "ada@example.com",
      role: "user",
      provider: "google",
    });
    vi.spyOn(dbConfig, "isDatabaseConnected").mockReturnValue(true);
    vi.spyOn(UserModel, "findById").mockResolvedValueOnce(null);

    const missingUserRes = await request(app)
      .get("/api/auth/me")
      .set("Cookie", [`${AUTH_COOKIE_NAME}=${validToken}`]);
    expect(missingUserRes.status).toBe(401);
    expect(missingUserRes.body.error.code).toBe("USER_NOT_FOUND");

    // CORS credentials check
    const corsRes = await request(app)
      .get("/api/auth/providers")
      .set("Origin", "http://localhost:3000");
    expect(corsRes.status).toBe(200);
    expect(corsRes.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
    expect(corsRes.headers["access-control-allow-credentials"]).toBe("true");

    // CSRF cross-origin POST guard
    const csrfRes = await request(app)
      .post("/api/auth/logout")
      .set("Origin", "https://malicious.example");
    expect(csrfRes.status).toBe(403);
    expect(csrfRes.body.error.code).toBe("CSRF_ORIGIN_MISMATCH");
  });

  it("blocks password login cleanly on Google-only accounts without crashing", async () => {
    const app = createApp();
    const googleUser = makeFakeUserDoc({ passwordHash: null, provider: "google" });

    vi.spyOn(UserModel, "findOne").mockReturnValue({
      select: vi.fn().mockResolvedValueOnce(googleUser),
    } as never);

    const res = await request(app).post("/api/auth/login").send({
      email: "ada@example.com",
      password: "SomePassword123",
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("USE_GOOGLE_SIGNIN");
  });
});
