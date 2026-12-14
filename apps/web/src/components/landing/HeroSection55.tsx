"use client";

import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { LiquidButton } from "@/components/ui/liquid-button";
import { MorphText } from "@/components/ui/morph-text";
import { type SampleAsset } from "@/lib/sample-catalog";
import { useWorkspaceStore } from "@/stores/workspace-store";

export interface HeroSection55Props {
  activeSample?: SampleAsset;
}

/**
 * Centered landing hero over the 3D multi-color PerspectiveGrid:
 * large display typography, subtitle, and LiquidButtons.
 */
export function HeroSection55({ activeSample }: HeroSection55Props) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { isAuthenticated } = useAuth();
  const { setMode, setPreviewModel } = useWorkspaceStore();

  return (
    <section className="relative flex items-center overflow-hidden bg-transparent pointer-events-none">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.62)_0%,transparent_72%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pt-12 pb-6 sm:px-6 sm:pt-14 sm:pb-8 lg:pt-16 lg:pb-10">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center pointer-events-auto">
          <h1 className="mx-auto w-full text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl xl:text-[82px] lg:leading-[1.03]">
            <span className="block">From imagination</span>
            <MorphText
              words={["to 3D geometry.", "to textured mesh.", "to studio GLB."]}
              interval={5000}
              fontSize="inherit"
              fontFamily="var(--font-sans)"
              className="w-full"
              textClassName="font-semibold tracking-tight text-white"
            />
          </h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg"
          >
            Write the prompt and upload images and we will convert that into 3D model
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 flex flex-wrap items-center justify-center gap-3.5"
          >
            <LiquidButton
              size="sm"
              variant="dark"
              borderColor="rgba(255,255,255,0.45)"
              onClick={() => {
                setMode("text-to-3d");
                if (activeSample) {
                  setPreviewModel({
                    url: activeSample.glbUrl,
                    title: activeSample.title,
                    isSample: true,
                  });
                }
                router.push(isAuthenticated ? "/workspace" : "/login?next=%2Fworkspace");
              }}
            >
              <span>Initialize Studio</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </LiquidButton>

            <LiquidButton
              size="sm"
              variant="accent"
              textColor="#818cf8"
              borderColor="rgba(97,95,255,0.55)"
              onClick={() => {
                if (!isAuthenticated) {
                  router.push("/login?next=%2Fworkspace");
                  return;
                }
                document.getElementById("studio-dock")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <span>Explore System</span>
              <ArrowDownRight className="h-3.5 w-3.5" />
            </LiquidButton>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
