"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { NotchNavbar, type NotchNavItem } from "@/components/vengeance/NotchNavbar";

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
        rightItems: markActive([{ href: "/#capabilities", label: "Work" }]),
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
    <Link
      href="/"
      className="text-sm font-extrabold tracking-tight text-white transition-opacity hover:opacity-80 whitespace-nowrap"
    >
      MeshForge
    </Link>
  );

  const rightActions = (
    <button
      type="button"
      onClick={() => router.push("/studio")}
      className="inline-flex h-8 items-center justify-center rounded-md bg-[#F5F5F0] px-3.5 text-xs font-bold text-[#08090B] transition-colors hover:bg-white cursor-pointer whitespace-nowrap"
    >
      {variant === "marketing" ? "Create a 3D model" : "New Model"}
    </button>
  );

  const mobileActions = (
    <Link
      href="/studio"
      className="rounded-md bg-[#F5F5F0] px-3 py-1 text-xs font-bold text-[#08090B] whitespace-nowrap"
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
