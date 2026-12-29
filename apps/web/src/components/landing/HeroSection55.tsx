"use client";

import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { HeroShaderBackground } from "@/components/ui/hero-shader-background";
import { MorphText } from "@/components/ui/morph-text";
import { type SampleAsset } from "@/lib/sample-catalog";
import { useWorkspaceStore } from "@/stores/workspace-store";

export interface HeroSection55Props {
  activeSample?: SampleAsset;
}

/**
 * Centered editorial hero over the cursor-reactive shader background:
 * balanced headline, restrained copy, and flat primary CTAs.
 */
export function HeroSection55({ activeSample }: HeroSection55Props) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { setMode, setPreviewModel } = useWorkspaceStore();

  return (
    <section className="relative isolate overflow-hidden bg-transparent pointer-events-none">
      <HeroShaderBackground />
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pt-12 pb-8 sm:px-6 sm:pt-14 sm:pb-10 lg:pb-12">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center pointer-events-auto">
          <h1 className="mx-auto w-full text-balance text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl xl:text-[78px] lg:leading-[1.03]">
            <span className="block">From imagination</span>
            <MorphText
              words={["to 3D geometry.", "to textured mesh.", "to studio GLB."]}
              interval={5000}
              fontSize="inherit"
              fontFamily="var(--font-sans)"
              className="w-full"
              textClassName="font-extrabold tracking-tight text-white"
            />
          </h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-4 max-w-[46ch] text-balance text-sm font-medium leading-relaxed text-[#A1A1AA] sm:text-base"
          >
            Write a prompt or upload a photo to generate textured GLB, GLTF, or OBJ meshes.
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 flex flex-wrap items-center justify-center gap-3"
          >
            <button
              type="button"
              onClick={() => {
                setMode("image-to-3d");
                if (activeSample) {
                  setPreviewModel({
                    url: activeSample.glbUrl,
                    title: activeSample.title,
                    isSample: true,
                  });
                }
                router.push("/studio/image-to-3d");
              }}
              className="inline-flex h-11 items-center justify-center rounded-md bg-[#F5F5F0] px-6 text-xs font-bold text-[#08090B] transition-colors hover:bg-white cursor-pointer"
            >
              Initialize Studio
            </button>

            <button
              type="button"
              onClick={() => {
                document.getElementById("studio-dock")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex h-11 items-center justify-center rounded-md border border-white/20 bg-[#0A0B0D] px-6 text-xs font-semibold text-[#F5F5F0] transition-colors hover:border-white/40 hover:bg-[#121417] cursor-pointer"
            >
              Explore System
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
