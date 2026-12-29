"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { GenerationSocketBridge } from "@/components/providers/AppProviders";

export function ProtectedAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isFullHeightRoute =
    pathname === "/workspace" || pathname === "/studio" || pathname === "/studio/image-to-3d";

  return (
    <div
      className={
        isFullHeightRoute
          ? "min-h-screen flex flex-col bg-[#08090B] lg:h-screen lg:overflow-hidden"
          : "min-h-screen flex flex-col bg-[#101110]"
      }
    >
      <GenerationSocketBridge enabled />
      <Navbar variant="app" />
      <main className="flex-1 flex flex-col min-h-0">{children}</main>
    </div>
  );
}
