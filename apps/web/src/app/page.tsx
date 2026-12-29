"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Box, Cpu, Download, Gamepad2, Globe, Layers, Palette, Wand2 } from "lucide-react";
import { SiteFooter } from "@/components/arc/SiteFooter";
import { HeroSection55 } from "@/components/landing/HeroSection55";
import { HeroStudioDock } from "@/components/landing/HeroStudioDock";
import { Navbar } from "@/components/layout/Navbar";
import { ScrollProgressBar, ScrollReveal } from "@/components/reactbits/ScrollReveal";
import { KineticGrid } from "@/components/ui/kinetic-grid";
import {
  CylinderCarousel,
  type CylinderCarouselImage,
} from "@/components/vengeance/CylinderCarousel";
import { SAMPLE_GLB_ASSETS, type SampleAsset } from "@/lib/sample-catalog";
import { useWorkspaceStore } from "@/stores/workspace-store";

const SHOWCASE_3D_IMAGES: CylinderCarouselImage[] = [
  { src: "/showcase/hypercar-3d.jpg", alt: "Carbon Hypercar" },
  { src: "/showcase/drone-3d.jpg", alt: "Orbital Drone" },
  { src: "/showcase/helmet-3d.jpg", alt: "Titanium Helmet" },
  { src: "/showcase/watch-3d.jpg", alt: "Skeleton Chronograph" },
  { src: "/showcase/pavilion-3d.jpg", alt: "Cantilever Pavilion" },
  { src: "/showcase/sneaker-3d.jpg", alt: "Carbon Sneaker" },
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
      <KineticGrid />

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

      <section aria-labelledby="workflow-heading" className="bg-transparent">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 sm:py-20">
          <ScrollReveal className="mx-auto mb-10 max-w-2xl text-center pointer-events-auto">
            <p className="font-mono text-xs uppercase tracking-wider text-[#818CF8]">
              From idea to asset
            </p>
            <h2 id="workflow-heading" className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              A clear path to your next 3D model
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
              Start with a prompt or image, inspect the result in the studio, then export it for your project.
            </p>
          </ScrollReveal>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              { step: "01", icon: <Wand2 className="h-5 w-5" />, title: "Describe the shape", body: "Write a text prompt or add reference images to guide the model." },
              { step: "02", icon: <Box className="h-5 w-5" />, title: "Inspect the geometry", body: "Open the interactive preview, rotate the asset, and check its surface." },
              { step: "03", icon: <Download className="h-5 w-5" />, title: "Take it into your workflow", body: "Export a 3D asset and continue working in your preferred tools." },
            ].map((item) => (
              <ScrollReveal key={item.step} className="pointer-events-auto">
                <article className="h-full rounded-2xl border border-white/10 bg-[#090B12]/75 p-6 backdrop-blur-sm">
                  <div className="flex items-center justify-between text-[#A5B4FC]">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#818CF8]/20 bg-[#818CF8]/10">{item.icon}</span>
                    <span className="font-mono text-xs text-white/35">{item.step}</span>
                  </div>
                  <h3 className="mt-8 text-lg font-medium text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{item.body}</p>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="ecosystem-heading" className="bg-transparent">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <ScrollReveal className="pointer-events-auto">
            <p className="font-mono text-xs uppercase tracking-wider text-[#818CF8]">Made to move between tools</p>
            <h2 id="ecosystem-heading" className="mt-3 max-w-xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Create here. Keep building everywhere.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
              MeshForge fits into 3D design, game development, and web visualization workflows with portable model exports.
            </p>
            <Link href="/docs" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#C7D2FE] transition-colors hover:text-white">
              Explore the platform <ArrowUpRight className="h-4 w-4" />
            </Link>
          </ScrollReveal>

          <ScrollReveal delay={0.08} className="pointer-events-auto">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { icon: <Box className="h-5 w-5" />, name: "Blender", detail: "3D creation" },
                { icon: <Gamepad2 className="h-5 w-5" />, name: "Godot", detail: "Game projects" },
                { icon: <Globe className="h-5 w-5" />, name: "Three.js", detail: "Web experiences" },
                { icon: <Cpu className="h-5 w-5" />, name: "Unity", detail: "Real-time scenes" },
                { icon: <Layers className="h-5 w-5" />, name: "GLB / GLTF", detail: "Portable assets" },
                { icon: <Palette className="h-5 w-5" />, name: "PBR", detail: "Material maps" },
              ].map((tool) => (
                <div key={tool.name} className="rounded-xl border border-white/10 bg-[#090B12]/70 p-4 backdrop-blur-sm">
                  <div className="text-[#A5B4FC]">{tool.icon}</div>
                  <p className="mt-4 text-sm font-medium text-white">{tool.name}</p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">{tool.detail}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="bg-transparent">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <ScrollReveal className="pointer-events-auto overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#11152A]/90 via-[#0A0B12]/90 to-[#17102A]/80 px-6 py-10 text-center shadow-2xl backdrop-blur-md sm:px-12 sm:py-14">
            <p className="font-mono text-xs uppercase tracking-wider text-[#A5B4FC]">Your next asset starts here</p>
            <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Bring an idea into the studio.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#A1A1AA]">
              Explore the sample models, then open the workspace to try your own prompt or reference image.
            </p>
            <Link href="/workspace" className="mt-7 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white px-5 py-3 text-sm font-medium text-[#111] transition hover:bg-[#E4E4E7]">
              Open MeshForge Studio <ArrowUpRight className="h-4 w-4" />
            </Link>
          </ScrollReveal>
        </div>
      </section>

      {/* FOOTER (Arc UI SiteFooter) */}
      <SiteFooter className="pointer-events-auto" />
      </div>
    </div>
  );
}
