import passport, { type PassportStatic } from "passport";
import { Strategy as GoogleStrategy, type Profile } from "passport-google-oauth20";
import { env, getGoogleCallbackUrl } from "./env.js";
import { findOrCreateGoogleUser, type VerifiedGoogleProfile } from "../services/authService.js";
import { AppError } from "../utils/AppError.js";

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID.trim() && env.GOOGLE_CLIENT_SECRET.trim());
}

function sanitizeAvatarUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function resolveDisplayName(profile: Profile, email: string): string {
  const candidates = [
    profile.displayName,
    [profile.name?.givenName, profile.name?.familyName].filter(Boolean).join(" "),
    email.split("@")[0] ?? "Google User",
  ];

  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed && trimmed.length >= 2) {
      return trimmed.slice(0, 80);
    }
  }

  return "Google User";
}

export function extractVerifiedGoogleProfile(profile: Profile): VerifiedGoogleProfile {
  const googleId = profile.id?.trim();
  if (!googleId) {
    throw new AppError(400, "GOOGLE_PROFILE_INVALID", "Missing Google account identifier");
  }

  const rawEmails = Array.isArray(profile.emails) ? profile.emails : [];
  const jsonEmail = typeof profile._json?.email === "string" ? profile._json.email.trim() : "";
  const jsonVerified =
    typeof profile._json?.email_verified === "boolean" ? profile._json.email_verified : undefined;

  const verifiedEntry = rawEmails.find((entry) => entry.value && entry.verified === true);
  const firstEmail = verifiedEntry?.value?.trim() || rawEmails[0]?.value?.trim() || jsonEmail;

  if (!firstEmail) {
    throw new AppError(
      400,
      "GOOGLE_EMAIL_MISSING",
      "Google did not return an email address for this account."
    );
  }

  const isEmailVerified =
    Boolean(verifiedEntry) || (jsonVerified === true && firstEmail.toLowerCase() === jsonEmail.toLowerCase());

  if (!isEmailVerified) {
    throw new AppError(
      403,
      "GOOGLE_EMAIL_UNVERIFIED",
      "Please verify your Google email address before signing in."
    );
  }

  const avatar = sanitizeAvatarUrl(profile.photos?.[0]?.value ?? profile._json?.picture);

  return {
    googleId,
    email: firstEmail.toLowerCase(),
    name: resolveDisplayName(profile, firstEmail),
    avatar,
    emailVerified: true,
  };
}

export function configureGooglePassport(options?: {
  passportInstance?: PassportStatic;
  clientId?: string;
  clientSecret?: string;
  callbackUrl?: string;
}): PassportStatic {
  const instance = options?.passportInstance ?? passport;
  const clientID = options?.clientId ?? env.GOOGLE_CLIENT_ID.trim();
  const clientSecret = options?.clientSecret ?? env.GOOGLE_CLIENT_SECRET.trim();
  const callbackURL = options?.callbackUrl ?? getGoogleCallbackUrl(env);

  if (!clientID || !clientSecret) {
    return instance;
  }

  instance.use(
    "google",
    new GoogleStrategy(
      {
        clientID,
        clientSecret,
        callbackURL,
        scope: ["profile", "email"],
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const verifiedProfile = extractVerifiedGoogleProfile(profile);
          const user = await findOrCreateGoogleUser(verifiedProfile);
          done(null, {
            id: user._id.toString(),
            email: user.email,
            role: user.role,
            provider: user.provider,
          });
        } catch (err) {
          done(err as Error);
        }
      }
    )
  );

  return instance;
}

export { passport };
