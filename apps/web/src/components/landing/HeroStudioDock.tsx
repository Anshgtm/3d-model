"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Minus, RotateCw, Square, X } from "lucide-react";
import { CornerTicks } from "@/components/ui/corner-ticks";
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
  const { wireframe, autoRotate, setWireframe, setAutoRotate } = useViewerStore();
  const { setPreviewModel } = useWorkspaceStore();

  const handleLaunchWorkspace = () => {
    setPreviewModel({
      url: activeSample.glbUrl,
      title: activeSample.title,
      isSample: true,
    });
    router.push(`/studio?sample=${activeSample.id}`);
  };

  return (
    <div
      id="studio-dock"
      className="relative mx-auto w-full max-w-6xl border border-white/15 bg-[#090A0C]"
    >
      <CornerTicks size="md" />

      <div className="p-3 sm:p-6">
        <div className="mx-auto max-w-5xl overflow-hidden border border-white/12 bg-[#0D0E11]">
          {/* Flat Minimal Window Titlebar */}
          <div className="flex h-9 items-center justify-between border-b border-white/10 bg-[#0A0B0E] pl-4 select-none">
            <span className="text-xs font-semibold text-white">MeshForge</span>

            <div className="flex h-full items-center">
              <span
                aria-hidden="true"
                className="flex h-full w-10 items-center justify-center text-[#71776F]"
              >
                <Minus className="h-3 w-3" />
              </span>
              <span
                aria-hidden="true"
                className="flex h-full w-10 items-center justify-center text-[#71776F]"
              >
                <Square className="h-2.5 w-2.5" />
              </span>
              <span
                aria-hidden="true"
                className="flex h-full w-10 items-center justify-center text-[#71776F]"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* Studio Preview Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Sidebar Rail */}
            <aside className="flex flex-col justify-between gap-5 border-b border-white/10 bg-[#0A0B0E] p-4 lg:col-span-3 lg:border-b-0 lg:border-r">
              <div className="space-y-5">
                <nav aria-label="Preview navigation" className="space-y-1 text-xs font-semibold">
                  <Link
                    href="/studio"
                    className="block rounded-md px-2.5 py-1.5 text-[#F5F5F0] transition-colors hover:bg-white/[0.06]"
                  >
                    New Model
                  </Link>
                  <Link
                    href="/history"
                    className="block rounded-md px-2.5 py-1.5 text-[#92978F] transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    Library
                  </Link>
                  <button
                    type="button"
                    onClick={() => setWireframe(!wireframe)}
                    className="block w-full rounded-md px-2.5 py-1.5 text-left text-[#92978F] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
                  >
                    {wireframe ? "Solid View" : "Wireframe View"}
                  </button>
                </nav>

                <div className="space-y-1.5">
                  <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#71776F]">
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
                          className={`flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                            isActive
                              ? "border border-white/25 bg-white/[0.06] text-white"
                              : "border border-transparent text-[#92978F] hover:bg-white/[0.04] hover:text-white"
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
                  href="/studio"
                  className="text-xs font-semibold text-[#F5F5F0] hover:underline"
                >
                  Open Studio
                </Link>
              </div>
            </aside>

            {/* Interactive 3D Viewport */}
            <div className="flex flex-col justify-between bg-[#07080A] p-4 lg:col-span-9">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-[#F5F5F0]">
                  {activeSample.title}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setWireframe(!wireframe)}
                    className={`inline-flex h-7 items-center rounded-md border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      wireframe
                        ? "border-white/40 bg-white/10 text-white"
                        : "border-white/15 bg-transparent text-[#92978F] hover:text-white"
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
                        ? "border-white/40 bg-white/10 text-white"
                        : "border-white/15 bg-transparent text-[#92978F] hover:text-white"
                    }`}
                  >
                    <RotateCw className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="relative flex-1 min-h-[320px] sm:min-h-[360px] overflow-hidden border border-white/10 bg-[#050608]">
                <ModelViewer modelUrl={activeSample.glbUrl} compact={true} />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                <a
                  href={activeSample.glbUrl}
                  download
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/20 bg-transparent px-3 text-xs font-semibold text-[#F5F5F0] transition-colors hover:border-white/40 hover:bg-white/[0.04]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export GLB</span>
                </a>
                <button
                  type="button"
                  onClick={handleLaunchWorkspace}
                  className="inline-flex h-8 items-center rounded-md bg-[#F5F5F0] px-3.5 text-xs font-bold text-[#08090B] transition-colors hover:bg-white cursor-pointer"
                >
                  Open Studio
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
