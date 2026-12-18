"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NotchNavItem {
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  active?: boolean;
}

export interface NotchNavbarProps extends React.HTMLAttributes<HTMLElement> {
  leftItems: NotchNavItem[];
  rightItems: NotchNavItem[];
  logo: ReactNode;
  rightActions?: ReactNode;
  mobileActions?: ReactNode;
  onMobileNavigate?: () => void;
}

function NotchNavLink({ href, icon: Icon, label, active }: NotchNavItem) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap",
        active ? "text-white" : "text-[#A1A1AA] hover:text-white"
      )}
    >
      {Icon && (
        <Icon
          className={cn(
            "h-3.5 w-3.5 transition-opacity",
            active ? "opacity-100 text-[#F97316]" : "opacity-70 group-hover:opacity-100"
          )}
        />
      )}
      <span>{label}</span>
    </Link>
  );
}

/**
 * Vengeance UI NotchNavbar adapted for MeshForge's dark obsidian theme.
 */
export function NotchNavbar({
  leftItems,
  rightItems,
  logo,
  rightActions,
  mobileActions,
  className,
  ...props
}: NotchNavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const allItems = [...leftItems, ...rightItems];

  return (
    <>
      <header
        className={cn(
          "sticky top-0 inset-x-0 z-50 flex h-16 px-0 pointer-events-auto select-none",
          className
        )}
        {...props}
      >
        {/* Left Side Bar - Flexible width */}
        <div className="relative z-20 h-10 flex-1 min-w-0 bg-[#070709]/95 backdrop-blur-md">
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <line
              x1="0"
              y1="39.5"
              x2="100%"
              y2="39.5"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth={0.75}
            />
            <line
              x1="0"
              y1="36.5"
              x2="100%"
              y2="36.5"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={0.75}
            />
          </svg>
        </div>

        {/* Center Sculpted Notch Container - 3 Slices */}
        <div className="relative z-10 flex h-16 shrink-0 -ml-px max-w-full">
          {/* Left Notch Curve */}
          <div className="relative h-full w-[42px] sm:w-[50px] shrink-0">
            <div
              className="absolute inset-0 bg-[#070709]/95 backdrop-blur-md"
              style={{ clipPath: "path('M0 0 H50 V64 C25 64 25 40 0 40 Z')" }}
            />
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 50 64"
              preserveAspectRatio="none"
            >
              <path
                d="M0 39.5 C25 39.5 25 63.5 50 63.5"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth={0.75}
              />
              <path
                d="M0 36.5 C25 36.5 25 60.5 50 60.5"
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth={0.75}
              />
            </svg>
          </div>

          {/* Center Slice (Content Area) */}
          <div className="relative h-full flex-1 min-w-0 -ml-px">
            <div className="absolute inset-0 bg-[#070709]/95 backdrop-blur-md">
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                preserveAspectRatio="none"
              >
                <line
                  x1="0"
                  y1="63.5"
                  x2="100%"
                  y2="63.5"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth={0.75}
                />
                <line
                  x1="0"
                  y1="60.5"
                  x2="100%"
                  y2="60.5"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth={0.75}
                />
              </svg>
            </div>

            <div className="relative flex h-full w-full items-end justify-between gap-4 px-3 pb-2.5 md:px-6">
              {/* Desktop Left Nav */}
              <nav aria-label="Primary left" className="hidden md:flex items-center gap-6 mb-1 shrink-0">
                {leftItems.map((item) => (
                  <NotchNavLink key={item.href} {...item} />
                ))}
              </nav>

              {/* Mobile Menu Button */}
              <button
                type="button"
                className="md:hidden mb-0.5 rounded-md p-1 text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                onClick={() => setIsMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>

              {/* Center Brand Logo */}
              <div className="mx-2 flex shrink-0 items-center justify-center mb-0.5 md:mx-4">
                {logo}
              </div>

              {/* Desktop Right Nav + Auth */}
              <nav aria-label="Primary right" className="hidden md:flex items-center gap-5 shrink-0">
                {rightItems.map((item) => (
                  <NotchNavLink key={item.href} {...item} />
                ))}

                {rightActions && (
                  <div className="flex shrink-0 items-center gap-3 border-l border-white/10 pl-4">
                    {rightActions}
                  </div>
                )}
              </nav>

              {/* Mobile Right Quick Action */}
              <div className="flex items-center gap-2 md:hidden mb-0.5">
                {mobileActions}
              </div>
            </div>
          </div>

          {/* Right Notch Curve */}
          <div className="relative -ml-px h-full w-[42px] sm:w-[50px] shrink-0">
            <div
              className="absolute inset-0 bg-[#070709]/95 backdrop-blur-md"
              style={{ clipPath: "path('M0 0 H50 V40 C25 40 25 64 0 64 Z')" }}
            />
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 50 64"
              preserveAspectRatio="none"
            >
              <path
                d="M0 63.5 C25 63.5 25 39.5 50 39.5"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth={0.75}
              />
              <path
                d="M0 60.5 C25 60.5 25 36.5 50 36.5"
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth={0.75}
              />
            </svg>
          </div>
        </div>

        {/* Right Side Bar - Flexible width */}
        <div className="relative z-20 -ml-px h-10 flex-1 min-w-0 bg-[#070709]/95 backdrop-blur-md">
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <line
              x1="0"
              y1="39.5"
              x2="100%"
              y2="39.5"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth={0.75}
            />
            <line
              x1="0"
              y1="36.5"
              x2="100%"
              y2="36.5"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={0.75}
            />
          </svg>
        </div>
      </header>

      {/* Animated Mobile Menu Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-0 top-16 z-40 border-b border-white/10 bg-[#08090B]/95 p-4 shadow-2xl backdrop-blur-xl md:hidden pointer-events-auto"
          >
            <nav className="flex flex-col gap-1.5">
              {allItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#D4D4D8] transition-colors hover:bg-white/5 hover:text-white"
                >
                  {item.icon && <item.icon className="h-4 w-4 text-[#94A3B8]" />}
                  <span>{item.label}</span>
                </Link>
              ))}
              {mobileActions && (
                <div
                  className="mt-2 border-t border-white/10 pt-3 flex items-center gap-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {mobileActions}
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default NotchNavbar;
