"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { Box } from "lucide-react";
import { NotchNavbar, type NotchNavItem } from "@/components/vengeance/NotchNavbar";
import { LiquidButton } from "@/components/ui/liquid-button";

export function Navbar({ variant = "marketing" }: { variant?: "marketing" | "app" }) {
  const pathname = usePathname();
  const router = useRouter();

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
          { href: "/", label: "Home" },
          { href: "/#studio-dock", label: "Preview" },
        ]),
        rightItems: markActive([{ href: "/#capabilities", label: "Showcase" }]),
      };
    }

    return {
      leftItems: markActive([
        { href: "/studio", label: "Studio" },
        { href: "/history", label: "History" },
      ]),
      rightItems: markActive([{ href: "/", label: "Home" }]),
    };
  }, [variant, pathname]);

  const logo = (
    <Link href="/" className="flex items-center gap-2 text-[#F5F5F0] group">
      <div className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-[#08080A] transition-transform group-hover:scale-105">
        <Box className="h-3.5 w-3.5 text-[#F97316]" />
      </div>
      <span className="text-sm font-bold tracking-tight text-white">MeshForge</span>
    </Link>
  );

  const rightActions = (
    <LiquidButton size="sm" variant="dark" onClick={() => router.push("/studio")}>
      {variant === "marketing" ? "Open Studio" : "New Model"}
    </LiquidButton>
  );

  const mobileActions = (
    <Link
      href="/studio"
      className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#101110]"
    >
      Studio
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
