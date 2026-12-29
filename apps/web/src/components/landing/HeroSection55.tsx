"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { CornerTicks } from "@/components/ui/corner-ticks";
import { HeroShaderBackground } from "@/components/ui/hero-shader-background";
import { MorphText } from "@/components/ui/morph-text";
import { type SampleAsset } from "@/lib/sample-catalog";
import { useWorkspaceStore } from "@/stores/workspace-store";

export interface HeroSection55Props {
  activeSample?: SampleAsset;
}

/**
 * Centered editorial hero over the monochrome perspective grid:
 * balanced headline, restrained copy, flat primary CTA, honest slot readout,
 * and giant "MESHFORGE" watermark behind the corner-ticked 3D subject card.
 */
export function HeroSection55({ activeSample }: HeroSection55Props) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { setMode, setPreviewModel } = useWorkspaceStore();
  const stageRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "end start"],
  });

  const watermarkY = useTransform(scrollYProgress, [0, 1], [18, -26]);
  const subjectY = useTransform(scrollYProgress, [0, 1], [24, -14]);

  return (
    <section className="relative isolate overflow-hidden bg-transparent pointer-events-none">
      <HeroShaderBackground />
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pt-12 pb-8 sm:px-6 sm:pt-14 sm:pb-12">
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
                setMode("text-to-3d");
                if (activeSample) {
                  setPreviewModel({
                    url: activeSample.glbUrl,
                    title: activeSample.title,
                    isSample: true,
                  });
                }
                router.push("/studio");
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

          <p className="mt-3 text-[11px] font-medium tracking-wide text-[#71776F]">
            1 GPU slot open · 3 sample GLBs ready · Self-hosted
          </p>
        </div>

        {/* Centerpiece subject with giant watermark text layered behind */}
        <div
          ref={stageRef}
          className="relative mx-auto mt-14 flex w-full max-w-5xl items-center justify-center sm:mt-16 pointer-events-auto"
        >
          <motion.span
            aria-hidden="true"
            style={prefersReducedMotion ? undefined : { y: watermarkY }}
            className="pointer-events-none select-none absolute inset-x-0 z-0 text-center font-extrabold uppercase tracking-[0.06em] text-white/[0.06] leading-none text-[clamp(3.2rem,14vw,11rem)]"
          >
            MESHFORGE
          </motion.span>

          <motion.figure
            style={prefersReducedMotion ? undefined : { y: subjectY }}
            className="relative z-10 w-[290px] sm:w-[320px] bg-[#07080A] border border-white/15"
          >
            <CornerTicks size="md" />
            <div className="aspect-[3/4] w-full overflow-hidden bg-[#050608]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/showcase/hypercar-3d.jpg"
                alt="Carbon Hypercar 3D render"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="flex items-center justify-between border-t border-white/10 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              <span>Carbon Hypercar</span>
              <span className="text-[#71776F]">GLB 2.0</span>
            </figcaption>
          </motion.figure>
        </div>
      </div>
    </section>
  );
}
