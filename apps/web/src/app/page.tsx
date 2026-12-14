"use client";

import { useState } from "react";
import { SiteFooter } from "@/components/arc/SiteFooter";
import { HeroSection55 } from "@/components/landing/HeroSection55";
import { HeroStudioDock } from "@/components/landing/HeroStudioDock";
import { Navbar } from "@/components/layout/Navbar";
import { ScrollProgressBar, ScrollReveal } from "@/components/reactbits/ScrollReveal";
import { PerspectiveGrid } from "@/components/ui/perspective-grid";
import {
  CylinderCarousel,
  type CylinderCarouselImage,
} from "@/components/vengeance/CylinderCarousel";
import { SAMPLE_GLB_ASSETS, type SampleAsset } from "@/lib/sample-catalog";
import { useWorkspaceStore } from "@/stores/workspace-store";

const SHOWCASE_3D_IMAGES: CylinderCarouselImage[] = [
  { src: "/showcase/hypercar-3d.jpg", alt: "Carbon Hypercar — Text-to-3D" },
  { src: "/showcase/drone-3d.jpg", alt: "Orbital Drone — TRELLIS.2" },
  { src: "/showcase/helmet-3d.jpg", alt: "Titanium Visor Helmet — PBR Mesh" },
  { src: "/showcase/watch-3d.jpg", alt: "Skeleton Chronograph — Image-to-3D" },
  { src: "/showcase/pavilion-3d.jpg", alt: "Cantilever Pavilion — GLB 2.0" },
  { src: "/showcase/sneaker-3d.jpg", alt: "Carbon Knit Sneaker — TripoSR" },
];

export default function HomePage() {
  const [activeSample, setActiveSample] = useState<SampleAsset>(SAMPLE_GLB_ASSETS[0]!);
  const { setDraftPrompt, setMode, setPreviewModel } = useWorkspaceStore();

  const handleSelectSample = (sample: SampleAsset) => {
    setActiveSample(sample);
    setMode("text-to-3d");
    setDraftPrompt(sample.promptExample);
    setPreviewModel({
      url: sample.glbUrl,
      title: sample.title,
      isSample: true,
    });
  };

  return (
    <div className="relative min-h-screen bg-black text-[#F5F5F5]">
      <ScrollProgressBar />

      {/* Global 3D Perspective Grid Background */}
      <div className="fixed inset-0 z-0">
        <PerspectiveGrid
          gridSize={22}
          fadeRadius={92}
          className="bg-black dark:bg-black dark:[--fade-stop:#000000]"
        />
      </div>

      <div className="relative z-10 pointer-events-none">
        <Navbar variant="marketing" />

      {/* 1. HERO 55 (Centered Hero + Pill Prompt Bar) */}
      <HeroSection55 activeSample={activeSample} />

      {/* 2. DOCKED WINDOWS 11 STUDIO PREVIEW */}
      <section className="bg-transparent">
        <div className="mx-auto max-w-[1440px] px-4 pt-2 pb-12 sm:px-6 sm:pt-4 sm:pb-16">
          <ScrollReveal delay={0.05} className="pointer-events-auto">
            <HeroStudioDock activeSample={activeSample} onSelectSample={handleSelectSample} />
          </ScrollReveal>
        </div>
      </section>

      {/* 3. 3D CYLINDER WORK SHOWCASE */}
      <section id="capabilities" className="bg-transparent">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12">
          <ScrollReveal delay={0.05} className="pointer-events-auto">
            <CylinderCarousel
              images={SHOWCASE_3D_IMAGES}
              cardWidth={230}
              animationDuration={32}
            />
          </ScrollReveal>
        </div>
      </section>

      {/* FOOTER (Arc UI SiteFooter) */}
      <SiteFooter className="pointer-events-auto" />
      </div>
    </div>
  );
}
