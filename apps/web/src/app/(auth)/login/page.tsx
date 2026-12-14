"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@platform/shared-validation";
import { PasswordField } from "@/components/arc/PasswordField";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { ErrorState } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi, extractApiErrorMessage, sanitizeSafeRedirectPath } from "@/lib/api-client";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading, setUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const oauthError = searchParams.get("oauthError");
  const redirectTo = sanitizeSafeRedirectPath(searchParams.get("next"), "/dashboard");

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isLoading, isAuthenticated, redirectTo, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      const { user } = await authApi.login(values);
      setUser(user);
      router.push(redirectTo);
    } catch (error) {
      setServerError(extractApiErrorMessage(error, "Unable to sign in"));
    }
  };

  return (
    <AuthCardShell
      title="Welcome back"
      subtitle="Sign in with Google or your email to open your 3D workspace."
      oauthError={oauthError}
      redirectTo={redirectTo}
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-medium text-[#F5F5F0] hover:underline">
            Create account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {serverError && <ErrorState title="Sign in failed" message={serverError} />}

        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs font-medium text-[#F5F5F0]">
            Work email
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            className="h-9.5 border-[#2B302B] bg-[#101110] text-sm"
            {...register("email")}
          />
          {errors.email && <p className="text-[11px] text-[#EF4444]">{errors.email.message}</p>}
        </div>

        <PasswordField
          id="password"
          label="Password"
          placeholder="••••••••"
          error={errors.password?.message}
          labelRight={
            <Link
              href="/forgot-password"
              className="text-[11px] text-[#92978F] transition-colors hover:text-[#F5F5F0]"
            >
              Forgot password?
            </Link>
          }
          {...register("password")}
        />

        <Button
          type="submit"
          className="h-10 w-full rounded-lg bg-[#F5F5F0] text-sm font-medium text-[#101110] hover:bg-white"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </AuthCardShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <LoginFormContent />
    </Suspense>
  );
}
