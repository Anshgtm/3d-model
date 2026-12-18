"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterInput } from "@platform/shared-validation";
import { PasswordField } from "@/components/arc/PasswordField";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { ErrorState } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi, extractApiErrorMessage, sanitizeSafeRedirectPath } from "@/lib/api-client";

function RegisterFormContent() {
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
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  const passwordValue = watch("password") ?? "";

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    try {
      const { user } = await authApi.register(values);
      setUser(user);
      router.push(redirectTo);
    } catch (error) {
      setServerError(extractApiErrorMessage(error, "Unable to create account"));
    }
  };

  return (
    <AuthCardShell
      title="Create your account"
      subtitle="Sign up with Google or your email."
      oauthError={oauthError}
      redirectTo={redirectTo}
      footer={
        <>
          Have an account?{" "}
          <Link href="/login" className="font-medium text-[#F5F5F0] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {serverError && <ErrorState title="Registration failed" message={serverError} />}

        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-xs font-medium text-[#F5F5F0]">
            Full name
          </Label>
          <Input
            id="name"
            placeholder="Jasmine Brooks"
            className="h-9.5 border-[#2B302B] bg-[#101110] text-sm"
            {...register("name")}
          />
          {errors.name && <p className="text-[11px] text-[#EF4444]">{errors.name.message}</p>}
        </div>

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
          description="Use 8 or more characters."
          showStrength
          strengthValue={passwordValue}
          error={errors.password?.message}
          {...register("password")}
        />

        <Button
          type="submit"
          className="h-10 w-full rounded-lg bg-[#F5F5F0] text-sm font-semibold text-[#101110] hover:bg-white"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthCardShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <RegisterFormContent />
    </Suspense>
  );
}
