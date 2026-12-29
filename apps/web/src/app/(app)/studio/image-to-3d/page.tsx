"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_DIMENSION,
  MAX_IMAGE_UPLOAD_BYTES,
  MIN_IMAGE_DIMENSION,
} from "@platform/shared-validation";
import { CornerTicks } from "@/components/ui/corner-ticks";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ModelViewer } from "@/components/viewer/ModelViewerCanvas";
import {
  extractApiErrorMessage,
  tripoApi,
  type TripoModelOption,
  type TripoTaskDto,
} from "@/lib/api-client";
import { SAMPLE_GLB_ASSETS } from "@/lib/sample-catalog";
import { useToastStore } from "@/stores/toast-store";

const FALLBACK_MODELS: TripoModelOption[] = [
  {
    id: "v3.1-20260211",
    label: "Tripo H3.1",
    description: "High-precision geometry and PBR textures",
    tier: "Recommended",
  },
  {
    id: "v3.0-20250812",
    label: "Tripo H3.0",
    description: "Balanced stability and detail",
    tier: "Stable",
  },
  {
    id: "P1-20260311",
    label: "Tripo P1",
    description: "Fast, clean low-poly topology",
    tier: "Fast",
  },
  {
    id: "v3.5-20261108",
    label: "Tripo H3.5",
    description: "Flagship detail and materials",
    tier: "Flagship",
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image dimensions."));
    };
    img.src = objectUrl;
  });
}

function isTerminalStatus(status: TripoTaskDto["status"] | undefined): boolean {
  return (
    status === "success" ||
    status === "failed" ||
    status === "cancelled" ||
    status === "banned" ||
    status === "expired"
  );
}

export default function ImageTo3dStudioPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(
    null
  );
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [modelId, setModelId] = useState<string>("v3.1-20260211");
  const [textureEnabled, setTextureEnabled] = useState(true);
  const [pbrEnabled, setPbrEnabled] = useState(true);

  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(SAMPLE_GLB_ASSETS[0]?.glbUrl ?? null);
  const [viewerTitle, setViewerTitle] = useState<string>(
    SAMPLE_GLB_ASSETS[0]?.title ?? "Sample Preview"
  );
  const [viewerIsSample, setViewerIsSample] = useState<boolean>(true);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const {
    data: statusData,
    isLoading: isStatusLoading,
    refetch: refetchStatus,
    isFetching: isStatusFetching,
  } = useQuery({
    queryKey: ["tripo-status"],
    queryFn: () => tripoApi.status(),
    staleTime: 30_000,
    retry: false,
  });

  const { data: tasksData } = useQuery({
    queryKey: ["tripo-tasks"],
    queryFn: () => tripoApi.listTasks(),
    staleTime: 10_000,
    retry: false,
  });

  const savedTasks = useMemo(() => tasksData?.tasks ?? [], [tasksData]);
  const models = statusData?.models?.length ? statusData.models : FALLBACK_MODELS;
  const selectedModelMeta = models.find((m) => m.id === modelId) ?? models[0]!;

  const { data: activeTaskData } = useQuery({
    queryKey: ["tripo-task", activeTaskId],
    queryFn: () => tripoApi.getTask(activeTaskId!),
    enabled: Boolean(activeTaskId),
    refetchInterval: (query) => {
      const task = query.state.data?.task;
      if (!task || isTerminalStatus(task.status)) return false;
      return 3000;
    },
    retry: 1,
  });

  const activeTask =
    activeTaskData?.task ?? savedTasks.find((t) => t.taskId === activeTaskId) ?? null;

  useEffect(() => {
    if (!activeTask) return;
    if (activeTask.status === "success" && activeTask.localModelCached) {
      setViewerUrl(tripoApi.getModelUrl(activeTask.taskId));
      setViewerTitle(activeTask.fileName);
      setViewerIsSample(false);
      void queryClient.invalidateQueries({ queryKey: ["tripo-tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["tripo-status"] });
    } else if (
      activeTask.status === "failed" ||
      activeTask.status === "cancelled" ||
      activeTask.status === "banned" ||
      activeTask.status === "expired"
    ) {
      void queryClient.invalidateQueries({ queryKey: ["tripo-tasks"] });
    }
  }, [activeTask, queryClient]);

  const acceptFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setFileError(null);
      setSubmitError(null);

      if (
        !ALLOWED_IMAGE_MIME_TYPES.includes(
          file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
        )
      ) {
        setFileError("Only PNG, JPG, JPEG, and WEBP images are supported.");
        return;
      }

      if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        setFileError(`Image must be ${Math.round(MAX_IMAGE_UPLOAD_BYTES / (1024 * 1024))} MB or smaller.`);
        return;
      }

      try {
        const dims = await readImageDimensions(file);
        if (
          dims.width < MIN_IMAGE_DIMENSION ||
          dims.height < MIN_IMAGE_DIMENSION ||
          dims.width > MAX_IMAGE_DIMENSION ||
          dims.height > MAX_IMAGE_DIMENSION
        ) {
          setFileError(
            `Image dimensions (${dims.width}×${dims.height}) must be between ${MIN_IMAGE_DIMENSION}px and ${MAX_IMAGE_DIMENSION}px.`
          );
          return;
        }

        if (localPreviewUrl) {
          URL.revokeObjectURL(localPreviewUrl);
        }
        const nextUrl = URL.createObjectURL(file);
        setSelectedFile(file);
        setLocalPreviewUrl(nextUrl);
        setImageDimensions(dims);
      } catch (err) {
        setFileError(err instanceof Error ? err.message : "Could not read selected image.");
      }
    },
    [localPreviewUrl]
  );

  const clearSelectedFile = useCallback(() => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setSelectedFile(null);
    setLocalPreviewUrl(null);
    setImageDimensions(null);
    setFileError(null);
    setSubmitError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [localPreviewUrl]);

  const generateMutation = useMutation({
    mutationFn: () => {
      if (!selectedFile) {
        throw new Error("Select an image from your desktop first.");
      }
      return tripoApi.generateImageTo3d({
        file: selectedFile,
        model: modelId,
        texture: textureEnabled,
        pbr: textureEnabled ? pbrEnabled : false,
      });
    },
    onSuccess: (res) => {
      setSubmitError(null);
      setActiveTaskId(res.task.taskId);
      queryClient.setQueryData(["tripo-task", res.task.taskId], res);
      void queryClient.invalidateQueries({ queryKey: ["tripo-tasks"] });
      pushToast({
        title: "Tripo task started",
        description: `Task ${res.task.taskId.slice(0, 8)} queued`,
        variant: "success",
      });
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err, "Failed to start Tripo Image-to-3D generation");
      setSubmitError(msg);
      pushToast({ title: "Generation failed", description: msg, variant: "error" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: string) => tripoApi.removeTask(taskId),
    onSuccess: (_data, taskId) => {
      if (activeTaskId === taskId) {
        setActiveTaskId(null);
      }
      void queryClient.invalidateQueries({ queryKey: ["tripo-tasks"] });
    },
  });

  const isRunning = activeTask !== null && !isTerminalStatus(activeTask.status);
  const canGenerate =
    Boolean(selectedFile) &&
    Boolean(statusData?.configured) &&
    !generateMutation.isPending &&
    !isRunning;

  const statusOverlay = isRunning
    ? {
        title: `Tripo ${activeTask?.status ?? "running"} (${activeTask?.progress ?? 0}%)`,
        subtitle: "Converting your reference image into a 3D GLB mesh...",
        isLoading: true,
      }
    : generateMutation.isPending
      ? {
          title: "Uploading image to Tripo AI",
          subtitle: "Preparing image-to-3D task...",
          isLoading: true,
        }
      : null;

  return (
    <div className="flex flex-1 flex-col bg-[#08090B] lg:min-h-0 lg:flex-row lg:overflow-hidden">
      {/* Left Control Column */}
      <aside className="flex flex-col gap-5 border-b border-white/10 bg-[#0A0B0E] p-5 sm:p-6 lg:w-[440px] lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#92978F] transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </Link>
            <Link
              href="/studio"
              className="text-[11px] font-medium text-[#92978F] transition-colors hover:text-white"
            >
              Text-to-3D Studio →
            </Link>
          </div>

          <div className="space-y-1">
            <h1 className="text-xl font-extrabold tracking-tight text-white">
              Image-to-3D Studio
            </h1>
            <p className="text-xs font-medium leading-relaxed text-[#92978F]">
              Upload an image from your desktop or local storage to generate a downloadable GLB
              model with Tripo AI.
            </p>
          </div>
        </div>

        {/* Live Tripo Connection Bar */}
        <div className="relative border border-white/12 bg-[#07080A] px-3.5 py-2.5">
          <CornerTicks size="sm" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  statusData?.reachable
                    ? "bg-[#22C55E]"
                    : statusData?.configured
                      ? "bg-amber-400"
                      : "bg-[#EF4444]"
                }`}
              />
              <span className="truncate text-[11px] font-semibold text-[#F5F5F0]">
                {isStatusLoading
                  ? "Checking Tripo API..."
                  : statusData?.reachable
                    ? "Tripo API connected"
                    : statusData?.configured
                      ? "Tripo key found · unreachable"
                      : "TRIPO_API_KEY missing"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void refetchStatus()}
              disabled={isStatusFetching}
              aria-label="Refresh Tripo status"
              className="text-[#92978F] transition-colors hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isStatusFetching ? "animate-spin" : ""}`} />
            </button>
          </div>

          {statusData?.reachable && typeof statusData.balance === "number" && (
            <p className="mt-1 text-[10px] font-medium text-[#71776F]">
              Balance: {statusData.balance} credits
              {statusData.balanceAmount && statusData.currency
                ? ` (${statusData.balanceAmount} ${statusData.currency})`
                : ""}
            </p>
          )}
          {!statusData?.reachable && statusData?.error && (
            <p className="mt-1 text-[10px] leading-snug text-amber-300">{statusData.error}</p>
          )}
        </div>

        {/* Desktop / Local Storage Image Picker */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="desktop-image-input" className="text-xs font-semibold text-white">
              Source Image
            </Label>
            <span className="text-[10px] text-[#71776F]">PNG · JPG · WEBP</span>
          </div>

          <input
            ref={fileInputRef}
            id="desktop-image-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => void acceptFile(e.target.files?.[0])}
          />

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void acceptFile(e.dataTransfer.files?.[0]);
            }}
            className={`relative flex min-h-[210px] flex-col items-center justify-center border border-dashed p-4 text-center transition-colors cursor-pointer ${
              isDragging
                ? "border-[#F5F5F0] bg-white/[0.06]"
                : "border-white/20 bg-[#050608] hover:border-white/40"
            }`}
          >
            <CornerTicks size="sm" />

            {localPreviewUrl && selectedFile ? (
              <div className="w-full space-y-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={localPreviewUrl}
                  alt={selectedFile.name}
                  className="mx-auto max-h-40 border border-white/10 object-contain"
                />
                <div className="space-y-0.5">
                  <p className="truncate text-xs font-semibold text-white">{selectedFile.name}</p>
                  <p className="text-[10px] text-[#71776F]">
                    {imageDimensions ? `${imageDimensions.width}×${imageDimensions.height} px · ` : ""}
                    {formatBytes(selectedFile.size)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2 py-4">
                <Upload className="mx-auto h-5 w-5 text-[#A1A1AA]" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">
                    Drop an image or click to browse
                  </p>
                  <p className="text-[10px] text-[#71776F]">
                    Desktop or local storage · Max 15 MB · 128–4096 px
                  </p>
                </div>
              </div>
            )}
          </div>

          {selectedFile && (
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 text-[11px]"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Replace image</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={clearSelectedFile}
                className="h-8 text-[11px] text-[#92978F] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </Button>
            </div>
          )}

          {fileError && (
            <p className="flex items-start gap-1.5 text-[11px] text-[#EF4444]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{fileError}</span>
            </p>
          )}
        </div>

        {/* Model Selection */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-white">Tripo AI Model</Label>
            <Select value={modelId} onValueChange={setModelId}>
              <SelectTrigger className="border-white/15 bg-[#050608] text-xs font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {models.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label} — {item.tier}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[10px] leading-relaxed text-[#71776F]">
              {selectedModelMeta.description}. Uses Tripo Cloud API v3 via server-side{" "}
              <code className="text-[#A1A1AA]">TRIPO_API_KEY</code>. For self-hosted MIT
              open-source <code className="text-[#A1A1AA]">TripoSR</code>, use the local AI engine.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex items-center gap-2 border border-white/10 bg-[#050608] px-3 py-2 text-[11px] font-medium text-[#F5F5F0] cursor-pointer">
              <input
                type="checkbox"
                checked={textureEnabled}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setTextureEnabled(checked);
                  if (!checked) setPbrEnabled(false);
                }}
                className="accent-[#F5F5F0]"
              />
              <span>Textures</span>
            </label>
            <label
              className={`flex items-center gap-2 border border-white/10 bg-[#050608] px-3 py-2 text-[11px] font-medium cursor-pointer ${
                textureEnabled ? "text-[#F5F5F0]" : "text-[#5A605C] opacity-60"
              }`}
            >
              <input
                type="checkbox"
                checked={pbrEnabled}
                disabled={!textureEnabled}
                onChange={(e) => setPbrEnabled(e.target.checked)}
                className="accent-[#F5F5F0]"
              />
              <span>PBR Materials</span>
            </label>
          </div>
        </div>

        {submitError && (
          <div className="border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2.5 text-[11px] leading-relaxed text-red-200">
            {submitError}
          </div>
        )}

        {/* Primary Action */}
        <Button
          type="button"
          disabled={!canGenerate}
          onClick={() => generateMutation.mutate()}
          className="h-11 w-full rounded-md bg-[#F5F5F0] text-xs font-bold text-[#08090B] hover:bg-white disabled:opacity-45"
        >
          {generateMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Uploading to Tripo AI...</span>
            </>
          ) : isRunning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating ({activeTask?.progress ?? 0}%)...</span>
            </>
          ) : (
            <span>Generate 3D Model</span>
          )}
        </Button>

        {/* Active Task Status */}
        {activeTask && (
          <div className="space-y-3 border border-white/12 bg-[#07080A] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {activeTask.status === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                ) : isTerminalStatus(activeTask.status) ? (
                  <AlertCircle className="h-4 w-4 text-[#EF4444]" />
                ) : (
                  <Loader2 className="h-4 w-4 animate-spin text-[#F5F5F0]" />
                )}
                <span className="text-xs font-semibold capitalize text-white">
                  {activeTask.status}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-[#A1A1AA]">
                {activeTask.progress}%
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden bg-white/10">
              <div
                className={`h-full transition-all duration-300 ${
                  activeTask.status === "success"
                    ? "bg-[#22C55E]"
                    : isTerminalStatus(activeTask.status)
                      ? "bg-[#EF4444]"
                      : "bg-[#F5F5F0]"
                }`}
                style={{ width: `${Math.max(4, activeTask.progress)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-[#71776F]">
              <span className="truncate">ID: {activeTask.taskId}</span>
              <span className="shrink-0">{activeTask.model}</span>
            </div>

            {activeTask.errorMessage && (
              <p className="text-[11px] text-[#EF4444]">{activeTask.errorMessage}</p>
            )}

            {activeTask.status === "success" && (
              <div className="flex flex-wrap gap-2">
                <a
                  href={tripoApi.getModelUrl(activeTask.taskId, true)}
                  download
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#F5F5F0] px-3 text-[11px] font-bold text-[#08090B] transition-colors hover:bg-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download GLB</span>
                </a>
                {activeTask.localModelCached && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-[11px]"
                    onClick={() => {
                      setViewerUrl(tripoApi.getModelUrl(activeTask.taskId));
                      setViewerTitle(activeTask.fileName);
                      setViewerIsSample(false);
                    }}
                  >
                    Load in Viewport
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Recent Generated Models */}
        {savedTasks.length > 0 && (
          <div className="space-y-2 border-t border-white/10 pt-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#71776F]">
              Recent Generations
            </p>
            <div className="space-y-1.5">
              {savedTasks.map((task) => {
                const isSelected = activeTaskId === task.taskId;
                return (
                  <div
                    key={task.taskId}
                    className={`flex items-center gap-2.5 border px-2.5 py-2 transition-colors ${
                      isSelected
                        ? "border-white/35 bg-white/[0.06]"
                        : "border-white/10 bg-[#050608] hover:border-white/25"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tripoApi.getInputUrl(task.taskId)}
                      alt={task.fileName}
                      className="h-9 w-9 shrink-0 border border-white/10 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTaskId(task.taskId);
                        if (task.status === "success" && task.localModelCached) {
                          setViewerUrl(tripoApi.getModelUrl(task.taskId));
                          setViewerTitle(task.fileName);
                          setViewerIsSample(false);
                        }
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="truncate text-[11px] font-semibold text-white">
                        {task.fileName}
                      </p>
                      <p className="text-[10px] capitalize text-[#71776F]">
                        {task.status} · {task.progress}%
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${task.fileName}`}
                      onClick={() => deleteMutation.mutate(task.taskId)}
                      className="shrink-0 p-1 text-[#71776F] transition-colors hover:text-[#EF4444] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      {/* Dominant 3D Viewport */}
      <section className="flex min-h-[420px] flex-1 flex-col lg:min-h-0">
        <ModelViewer
          modelUrl={viewerUrl}
          title={viewerTitle}
          isSample={viewerIsSample}
          emptyTitle="Upload an image to begin"
          emptyDescription="Choose an image from your desktop on the left and run Tripo AI Image-to-3D."
          statusOverlay={statusOverlay}
        />
      </section>
    </div>
  );
}
