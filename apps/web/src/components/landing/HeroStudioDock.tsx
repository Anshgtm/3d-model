"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Box,
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  Folder,
  Layers,
  Minus,
  Palette,
  PlusSquare,
  RotateCw,
  Search,
  Sparkles,
  Square,
  Terminal,
  Volume2,
  Wifi,
  X,
} from "lucide-react";
import { AnimatedCounter } from "@/components/arc/AnimatedCounter";
import { useAuth } from "@/components/auth/AuthProvider";
import { ModelViewer } from "@/components/viewer/ModelViewerCanvas";
import { SAMPLE_GLB_ASSETS, type SampleAsset } from "@/lib/sample-catalog";
import { useViewerStore } from "@/stores/viewer-store";
import { useWorkspaceStore } from "@/stores/workspace-store";

const PIPELINE_STEPS = [
  "Prompt & reference validation",
  "Background isolation",
  "Sparse 3D latent diffusion",
  "Geometric surface meshing",
  "PBR albedo & roughness bake",
  "Normals & Y-up normalization",
  "Mesh triangle optimization",
  "GLB 2.0 binary output",
] as const;

export function HeroStudioDock({
  activeSample,
  onSelectSample,
}: {
  activeSample: SampleAsset;
  onSelectSample: (sample: SampleAsset) => void;
}) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { wireframe, autoRotate, setWireframe, setAutoRotate } = useViewerStore();
  const { setPreviewModel } = useWorkspaceStore();

  const handleLaunchWorkspace = () => {
    setPreviewModel({
      url: activeSample.glbUrl,
      title: activeSample.title,
      isSample: true,
    });
    router.push(
      isAuthenticated ? `/workspace?sample=${activeSample.id}` : "/login?next=%2Fworkspace"
    );
  };

  return (
    <div
      id="studio-dock"
      className="relative mx-auto w-full max-w-6xl overflow-hidden rounded-2xl border border-white/15 bg-[#040919] shadow-[0_30px_100px_-24px_rgba(0,0,0,0.95)]"
    >
      {/* Windows 11 Bloom-inspired Dark Cobalt Desktop Wallpaper */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 22% 18%, rgba(37, 99, 235, 0.34), transparent 55%), radial-gradient(ellipse 65% 65% at 78% 72%, rgba(56, 189, 248, 0.24), transparent 58%), radial-gradient(ellipse 55% 45% at 52% 48%, rgba(29, 78, 216, 0.28), transparent 65%), linear-gradient(145deg, #030714 0%, #071430 48%, #04091A 100%)",
        }}
      />

      {/* Desktop Surface Padding & Floating Windows 11 App Window */}
      <div className="relative z-10 px-3 pt-5 pb-4 sm:px-8 sm:pt-10 sm:pb-6">
        {/* Floating Windows Notification Toast */}
        <div className="mb-3 ml-auto hidden w-fit items-center gap-3 rounded-xl border border-white/15 bg-[#0B1326]/90 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl md:flex lg:absolute lg:right-6 lg:top-4 lg:z-20">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB]/25 border border-[#60A5FA]/35 text-[#60A5FA]">
            <Box className="h-4 w-4" />
          </div>
          <div className="pr-2">
            <p className="text-xs font-medium text-white">Your 3D mesh is ready</p>
            <p className="text-[11px] text-[#94A3B8]">
              Click to inspect geometry or export GLB.
            </p>
          </div>
        </div>

        {/* Floating Windows 11 Studio Window */}
        <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-white/15 bg-[#080D1B]/92 shadow-[0_28px_80px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          {/* Windows 11 Titlebar (top-right Min / Max / Close controls) */}
          <div className="flex h-9 items-center justify-between border-b border-white/10 bg-[#0B1122]/95 pl-3.5 select-none">
            <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <Box className="h-3.5 w-3.5 text-[#60A5FA]" />
              <span className="font-medium text-white">MeshForge</span>
              <span className="hidden text-[#64748B] sm:inline">
                — {activeSample.title}
              </span>
            </div>

            <div className="flex h-full items-center">
              <span
                aria-hidden="true"
                className="flex h-full w-10 items-center justify-center text-[#94A3B8] hover:bg-white/5"
              >
                <Minus className="h-3 w-3" />
              </span>
              <span
                aria-hidden="true"
                className="flex h-full w-10 items-center justify-center text-[#94A3B8] hover:bg-white/5"
              >
                <Square className="h-2.5 w-2.5" />
              </span>
              <span
                aria-hidden="true"
                className="flex h-full w-10 items-center justify-center text-[#94A3B8] hover:bg-[#C42B1C] hover:text-white transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* 3-Column Studio Preview Layout (No full workspace forms) */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Sidebar Rail */}
            <aside className="flex flex-col justify-between gap-5 border-b border-white/10 bg-[#0A1020]/70 p-4 lg:col-span-3 lg:border-b-0 lg:border-r">
              <div className="space-y-5">
                <div className="flex items-center gap-2.5 px-1">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB]/20 border border-[#60A5FA]/30">
                    <Sparkles className="h-3.5 w-3.5 text-[#60A5FA]" />
                  </div>
                  <span className="text-xs font-semibold tracking-tight text-white">
                    MeshForge Studio
                  </span>
                </div>

                <nav aria-label="Preview navigation" className="space-y-1 text-xs">
                  <Link
                    href="/workspace"
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[#CBD5E1] transition-colors hover:bg-white/5 hover:text-white"
                  >
                    <PlusSquare className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span>New Model</span>
                  </Link>
                  <Link
                    href="/history"
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Library</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setWireframe(!wireframe)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>{wireframe ? "Solid PBR View" : "Materials & Mesh"}</span>
                  </button>
                  <Link
                    href="/docs"
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    <span>Pipelines</span>
                  </Link>
                </nav>

                <div className="space-y-1.5">
                  <p className="px-2.5 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                    Sample Projects
                  </p>
                  <div className="space-y-1">
                    {SAMPLE_GLB_ASSETS.map((sample) => {
                      const isActive = sample.id === activeSample.id;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => onSelectSample(sample)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                            isActive
                              ? "border border-[#60A5FA]/30 bg-[#1E3A8A]/40 text-white"
                              : "border border-transparent text-[#94A3B8] hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Folder
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isActive ? "text-[#60A5FA]" : "text-[#64748B]"
                              }`}
                            />
                            <span className="truncate">{sample.category}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-3 px-1 text-[11px] text-[#94A3B8]">
                <span>3 sample GLBs</span>
                <Link
                  href="/workspace"
                  className="font-medium text-[#60A5FA] hover:text-[#93C5FD]"
                >
                  Open Studio
                </Link>
              </div>
            </aside>

            {/* Center 3D Viewport Preview Card */}
            <div className="flex flex-col justify-between border-b border-white/10 bg-[#060913]/90 p-4 lg:col-span-5 lg:border-b-0 lg:border-r">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-[#E2E8F0]">
                  {activeSample.title}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setWireframe(!wireframe)}
                    className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] transition-colors cursor-pointer ${
                      wireframe
                        ? "border-[#60A5FA]/50 bg-[#2563EB]/25 text-white"
                        : "border-white/10 bg-white/5 text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    <Eye className="h-3 w-3" />
                    <span>Wire</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoRotate(!autoRotate)}
                    aria-label="Toggle Auto-Rotate"
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      autoRotate
                        ? "border-[#60A5FA]/50 bg-[#2563EB]/25 text-white"
                        : "border-white/10 bg-white/5 text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    <RotateCw className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="relative flex-1 min-h-[290px] sm:min-h-[320px] overflow-hidden rounded-xl border border-white/10 bg-[#04060D]">
                <ModelViewer modelUrl={activeSample.glbUrl} compact={true} />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                  <span className="text-[#CBD5E1]">Sample mesh ready</span>
                  <AnimatedCounter
                    value={activeSample.polygonsEstimate}
                    suffix=" tris"
                    className="!text-[11px] !font-mono !text-[#64748B]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={activeSample.glbUrl}
                    download
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-[#E2E8F0] transition-colors hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export GLB</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleLaunchWorkspace}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#2563EB] px-3 text-xs font-medium text-white transition-colors hover:bg-[#3B82F6] cursor-pointer"
                  >
                    <span>Open Workspace</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right AI Pipeline Checklist Column */}
            <div className="flex flex-col justify-between bg-[#0A1020]/55 p-5 lg:col-span-4">
              <div className="space-y-5">
                <h3 className="text-sm font-medium text-white">AI pipeline</h3>

                <div className="grid grid-cols-3 gap-3 border-b border-white/10 pb-4 text-xs">
                  <div>
                    <p className="text-[11px] text-[#64748B]">Mode</p>
                    <p className="mt-0.5 font-medium text-white">Text / Img</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Model</p>
                    <p className="mt-0.5 font-medium text-white">TRELLIS.2</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Output</p>
                    <p className="mt-0.5 font-mono font-medium text-white">GLB 2.0</p>
                  </div>
                </div>

                <ul className="space-y-2.5">
                  {PIPELINE_STEPS.map((step) => (
                    <li
                      key={step}
                      className="flex items-center gap-2.5 text-xs text-[#CBD5E1]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-6 border-t border-white/10 pt-3 font-mono text-[10px] text-[#64748B]">
                Sample GLB preview shown · Run full Text/Image inference inside /workspace.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Windows 11 Taskbar */}
      <div
        aria-hidden="true"
        className="relative z-10 flex h-10 items-center justify-between border-t border-white/10 bg-[#080E1E]/95 px-3.5 text-[11px] text-[#94A3B8] backdrop-blur-xl select-none"
      >
        <div className="hidden sm:flex items-center gap-2 text-[11px] text-[#CBD5E1]">
          <Cpu className="h-3.5 w-3.5 text-[#38BDF8]" />
          <span>CUDA Node</span>
        </div>

        <div className="mx-auto flex items-center gap-1.5 sm:mx-0">
          {/* Windows 11 Start Logo */}
          <div className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/10">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="1" width="6.5" height="6.5" rx="0.8" fill="#38BDF8" />
              <rect x="8.5" y="1" width="6.5" height="6.5" rx="0.8" fill="#38BDF8" />
              <rect x="1" y="8.5" width="6.5" height="6.5" rx="0.8" fill="#0284C7" />
              <rect x="8.5" y="8.5" width="6.5" height="6.5" rx="0.8" fill="#0284C7" />
            </svg>
          </div>

          <div className="hidden sm:flex h-7 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 text-[11px] text-[#94A3B8]">
            <Search className="h-3 w-3" />
            <span>Search</span>
          </div>

          {/* Active MeshForge Window Pin */}
          <div className="relative flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-[#60A5FA]">
            <Box className="h-3.5 w-3.5" />
            <span className="absolute bottom-0.5 h-[2px] w-3 rounded-full bg-[#60A5FA]" />
          </div>

          <div className="flex h-7 w-7 items-center justify-center rounded-md text-[#FBBF24]/90">
            <Folder className="h-3.5 w-3.5" />
          </div>
          <div className="flex h-7 w-7 items-center justify-center rounded-md text-[#94A3B8]">
            <Terminal className="h-3.5 w-3.5" />
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2.5 text-[10px] text-[#CBD5E1]">
          <Wifi className="h-3 w-3" />
          <Volume2 className="h-3 w-3" />
          <span className="font-mono">ENG</span>
        </div>
      </div>
    </div>
  );
}
