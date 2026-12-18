"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Minus, RotateCw, Square, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ModelViewer } from "@/components/viewer/ModelViewerCanvas";
import { SAMPLE_GLB_ASSETS, type SampleAsset } from "@/lib/sample-catalog";
import { useViewerStore } from "@/stores/viewer-store";
import { useWorkspaceStore } from "@/stores/workspace-store";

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
      <div className="relative z-10 px-3 py-5 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-white/15 bg-[#080D1B]/92 shadow-[0_28px_80px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          {/* Windows 11 Titlebar */}
          <div className="flex h-9 items-center justify-between border-b border-white/10 bg-[#0B1122]/95 pl-4 select-none">
            <span className="text-xs font-semibold text-white">MeshForge</span>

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

          {/* Studio Preview Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Sidebar Rail */}
            <aside className="flex flex-col justify-between gap-5 border-b border-white/10 bg-[#0A1020]/70 p-4 lg:col-span-3 lg:border-b-0 lg:border-r">
              <div className="space-y-5">
                <nav aria-label="Preview navigation" className="space-y-1 text-xs font-semibold">
                  <Link
                    href="/workspace"
                    className="block rounded-lg px-2.5 py-1.5 text-[#CBD5E1] transition-colors hover:bg-white/5 hover:text-white"
                  >
                    New Model
                  </Link>
                  <Link
                    href="/history"
                    className="block rounded-lg px-2.5 py-1.5 text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white"
                  >
                    Library
                  </Link>
                  <button
                    type="button"
                    onClick={() => setWireframe(!wireframe)}
                    className="block w-full rounded-lg px-2.5 py-1.5 text-left text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
                  >
                    {wireframe ? "Solid View" : "Wireframe View"}
                  </button>
                  <Link
                    href="/docs"
                    className="block rounded-lg px-2.5 py-1.5 text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white"
                  >
                    Docs
                  </Link>
                </nav>

                <div className="space-y-1.5">
                  <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Samples
                  </p>
                  <div className="space-y-1">
                    {SAMPLE_GLB_ASSETS.map((sample) => {
                      const isActive = sample.id === activeSample.id;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => onSelectSample(sample)}
                          className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                            isActive
                              ? "border border-[#60A5FA]/30 bg-[#1E3A8A]/40 text-white"
                              : "border border-transparent text-[#94A3B8] hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <span className="truncate">{sample.category}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 px-2">
                <Link
                  href="/workspace"
                  className="text-xs font-semibold text-[#60A5FA] hover:text-[#93C5FD]"
                >
                  Open Studio
                </Link>
              </div>
            </aside>

            {/* Interactive 3D Viewport */}
            <div className="flex flex-col justify-between bg-[#060913]/90 p-4 lg:col-span-9">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-[#E2E8F0]">
                  {activeSample.title}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setWireframe(!wireframe)}
                    className={`inline-flex h-7 items-center rounded-md border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      wireframe
                        ? "border-[#60A5FA]/50 bg-[#2563EB]/25 text-white"
                        : "border-white/10 bg-white/5 text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    Wireframe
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

              <div className="relative flex-1 min-h-[320px] sm:min-h-[360px] overflow-hidden rounded-xl border border-white/10 bg-[#04060D]">
                <ModelViewer modelUrl={activeSample.glbUrl} compact={true} />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                <a
                  href={activeSample.glbUrl}
                  download
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-[#E2E8F0] transition-colors hover:bg-white/10"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export GLB</span>
                </a>
                <button
                  type="button"
                  onClick={handleLaunchWorkspace}
                  className="inline-flex h-8 items-center rounded-lg bg-[#2563EB] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#3B82F6] cursor-pointer"
                >
                  Open Workspace
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
