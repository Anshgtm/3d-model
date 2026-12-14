"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Box } from "lucide-react";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { ErrorState } from "@/components/common/States";
import { PerspectiveGrid } from "@/components/ui/perspective-grid";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_cancelled: "Google sign-in was cancelled. You can try again or sign in with your email.",
  oauth_provider_error: "Google returned an authentication error. Please try again.",
  invalid_oauth_state: "Your sign-in session expired or could not be verified. Please try again.",
  email_missing: "Your Google account did not share an email address.",
  email_unverified: "Your Google email address is not verified. Verify it with Google and try again.",
  provider_conflict:
    "An account with this email already exists using email and password. Sign in with your password below.",
  database_unavailable:
    "Authentication service could not connect to the database. Please try again shortly.",
  oauth_not_configured:
    "Google OAuth is not configured on the backend yet (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).",
  oauth_failed: "Unable to complete Google sign-in. Please try again.",
};

export function AuthCardShell({
  title,
  subtitle,
  children,
  footer,
  oauthError,
  redirectTo = "/dashboard",
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  oauthError?: string | null;
  redirectTo?: string;
}) {
  const oauthErrorMessage = oauthError
    ? OAUTH_ERROR_MESSAGES[oauthError] ?? OAUTH_ERROR_MESSAGES.oauth_failed
    : null;

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-black px-4 py-10 text-[#F5F5F0]">
      <div className="fixed inset-0 z-0">
        <PerspectiveGrid
          gridSize={22}
          fadeRadius={92}
          className="bg-black dark:bg-black dark:[--fade-stop:#000000]"
        />
      </div>

      <div className="relative z-10 w-full max-w-[410px] pointer-events-none">
        <div className="pointer-events-auto">
          <Link
            href="/"
            className="mb-6 flex items-center justify-center gap-2.5 text-[#F5F5F0] transition-opacity hover:opacity-85"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2B302B] bg-[#171917]">
              <Box className="h-3.5 w-3.5 text-[#A3E635]" />
            </div>
            <span className="text-sm font-semibold tracking-tight">MeshForge</span>
          </Link>

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080909]/95 p-6 shadow-2xl sm:p-7 backdrop-blur-md">
            <div className="relative z-10 space-y-5">
              <div className="space-y-1">
                <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F0]">{title}</h1>
                <p className="text-xs leading-relaxed text-[#92978F]">{subtitle}</p>
              </div>

              {oauthErrorMessage && (
                <ErrorState title="Google sign-in failed" message={oauthErrorMessage} />
              )}

              <GoogleAuthButton redirectTo={redirectTo} />

              <div className="relative flex items-center justify-center">
                <div className="absolute inset-x-0 h-px bg-[#1E221E]" />
                <span className="relative bg-[#080909] px-3 text-[11px] text-[#71776F]">or</span>
              </div>

              {children}
            </div>
          </div>

          <div className="mt-5 text-center text-xs text-[#92978F]">{footer}</div>
        </div>
      </div>
    </div>
  );
}
