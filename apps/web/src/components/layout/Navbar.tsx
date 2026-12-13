"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Box, Clock, Cpu, FolderKanban, Home, Layers, LogOut } from "lucide-react";
import { NotchNavbar, type NotchNavItem } from "@/components/vengeance/NotchNavbar";
import { Button } from "@/components/ui/button";
import { LiquidButton } from "@/components/ui/liquid-button";
import { authApi } from "@/lib/api-client";

export function Navbar({ variant = "marketing" }: { variant?: "marketing" | "app" }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: meData } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => authApi.me(),
    retry: false,
    staleTime: 30_000,
  });

  const user = meData?.user ?? null;

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } finally {
      queryClient.setQueryData(["auth", "me"], null);
      queryClient.clear();
      router.push("/login");
    }
  };

  const { leftItems, rightItems } = useMemo<{
    leftItems: NotchNavItem[];
    rightItems: NotchNavItem[];
  }>(() => {
    const markActive = (items: NotchNavItem[]) =>
      items.map((item) => ({
        ...item,
        active:
          item.href === pathname ||
          (item.href !== "/" && !item.href.startsWith("/#") && pathname?.startsWith(item.href)),
      }));

    if (variant === "marketing") {
      return {
        leftItems: markActive([
          { href: "/", label: "Home", icon: Home },
          { href: "/#studio-dock", label: "Studio", icon: Layers },
        ]),
        rightItems: markActive([
          { href: "/#capabilities", label: "Capabilities", icon: Cpu },
          { href: "/docs", label: "Docs", icon: BookOpen },
        ]),
      };
    }

    return {
      leftItems: markActive([
        { href: "/workspace", label: "Workspace", icon: Box },
        { href: "/dashboard", label: "Dashboard", icon: FolderKanban },
      ]),
      rightItems: markActive([
        { href: "/history", label: "History", icon: Clock },
        { href: "/docs", label: "Docs", icon: BookOpen },
      ]),
    };
  }, [variant, pathname]);

  const logo = (
    <Link href="/" className="flex items-center gap-2 text-[#F5F5F0] group">
      <div className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-[#08080A] transition-transform group-hover:scale-105">
        <Box className="h-3.5 w-3.5 text-[#F97316]" />
      </div>
      <span className="text-sm font-semibold tracking-tight text-white">MeshForge</span>
    </Link>
  );

  const rightActions = user ? (
    <>
      <span className="rounded-full border border-white/10 bg-[#121214] px-2.5 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
        {user.credits} credits
      </span>
      {variant === "marketing" && (
        <LiquidButton size="sm" variant="dark" onClick={() => router.push("/workspace")}>
          Open Workspace
        </LiquidButton>
      )}
      <Button type="button" size="sm" variant="ghost" onClick={() => void handleLogout()}>
        <LogOut className="h-3.5 w-3.5" />
        <span>Logout</span>
      </Button>
    </>
  ) : (
    <>
      <Link
        href="/login"
        className="text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors whitespace-nowrap"
      >
        Login
      </Link>
      <LiquidButton size="sm" variant="dark" onClick={() => router.push("/workspace")}>
        Get Started
      </LiquidButton>
    </>
  );

  const mobileActions = user ? (
    <Link
      href="/workspace"
      className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#101110]"
    >
      Workspace
    </Link>
  ) : (
    <Link
      href="/login"
      className="rounded-full border border-white/15 bg-[#121214] px-3 py-1 text-xs font-medium text-white"
    >
      Login
    </Link>
  );

  return (
    <NotchNavbar
      leftItems={leftItems}
      rightItems={rightItems}
      logo={logo}
      rightActions={rightActions}
      mobileActions={mobileActions}
    />
  );
}
