"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Navbar } from "@/components/layout/Navbar";
import { GenerationSocketBridge } from "@/components/providers/AppProviders";
import { Skeleton } from "@/components/ui/skeleton";

export function ProtectedAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isWorkspaceRoute = pathname === "/workspace";
  const { isLoading, isAuthenticated, isError } = useAuth();

  useEffect(() => {
    if (!isLoading && (isError || !isAuthenticated)) {
      const nextTarget = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${nextTarget}`);
    }
  }, [isLoading, isError, isAuthenticated, pathname, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#101110]">
        <div className="h-14 border-b border-[#2B302B] px-6 flex items-center justify-between">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="mx-auto max-w-[1440px] p-6 space-y-4">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div
      className={
        isWorkspaceRoute
          ? "min-h-screen flex flex-col bg-[#101110] lg:h-screen lg:overflow-hidden"
          : "min-h-screen flex flex-col bg-[#101110]"
      }
    >
      <GenerationSocketBridge enabled={isAuthenticated} />
      <Navbar variant="app" />
      <main className="flex-1 flex flex-col min-h-0">{children}</main>
    </div>
  );
}
