"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader2, RotateCcw, Square } from "lucide-react";
import type {
  AiProviderId,
  GenerationQuality,
  GenerationType,
  ModelFormat,
  ProviderDescriptor,
} from "@platform/shared-types";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_DIMENSION,
  MAX_IMAGE_UPLOAD_BYTES,
  MIN_IMAGE_DIMENSION,
} from "@platform/shared-validation";
import { ErrorState } from "@/components/common/States";
import { ModelViewer } from "@/components/viewer/ModelViewerCanvas";
import { GenerationStatusBadge } from "@/components/workspace/GenerationStatusBadge";
import { ImageUploader } from "@/components/workspace/ImageUploader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  extractApiErrorMessage,
  generationsApi,
  modelsApi,
  providersApi,
  uploadsApi,
} from "@/lib/api-client";
import { SAMPLE_GLB_ASSETS } from "@/lib/sample-catalog";
import { useToastStore } from "@/stores/toast-store";
import { useWorkspaceStore } from "@/stores/workspace-store";

const PROMPT_CHIPS = [
  {
    label: "Sports Car",
    prompt:
      "A matte black futuristic sports car with carbon fiber spoilers, sharp LED headlights, and realistic alloy wheels.",
  },
  {
    label: "Orbital Drone",
    prompt:
      "An autonomous carbon and titanium reconnaissance drone with coated optical glass lens and compact thruster pods.",
  },
  {
    label: "Pavilion",
    prompt:
      "A modern cantilevered concrete and warm oak architectural pavilion on a minimal dark plinth.",
  },
] as const;

const FALLBACK_PROVIDERS: ProviderDescriptor[] = [
  {
    id: "txt2img-flux-trellis2",
    name: "FLUX.1 → TRELLIS.2",
    description: "Two-stage Text-to-Image → Image-to-3D",
    modes: ["text-to-3d"],
    strategy: "txt2img-to-3d",
    available: false,
    unavailableReason: "AI Engine service is offline",
    minVramGb: 24,
    license: "Apache 2.0 + MIT",
    licenseNotice: null,
    supportsMultiView: false,
    supportedFormats: ["glb", "obj"],
    isMock: false,
  },
  {
    id: "trellis2",
    name: "Microsoft TRELLIS.2 (4B)",
    description: "Primary Image-to-3D PBR generator",
    modes: ["image-to-3d"],
    strategy: "native",
    available: false,
    unavailableReason: "AI Engine service is offline",
    minVramGb: 24,
    license: "MIT",
    licenseNotice: null,
    supportsMultiView: true,
    supportedFormats: ["glb", "obj"],
    isMock: false,
  },
];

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
      reject(new Error("Could not read image dimensions"));
    };
    img.src = objectUrl;
  });
}

function StudioContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const {
    mode,
    draftPrompt: prompt,
    provider,
    quality,
    outputFormat,
    removeBackground,
    activeGenerationId,
    previewUrl,
    previewTitle,
    previewIsSample,
    setMode,
    setDraftPrompt: setPrompt,
    setProvider,
    setQuality,
    setOutputFormat,
    setActiveGenerationId,
    setPreviewModel,
    setDraftImage,
  } = useWorkspaceStore();

  const [uploadedLocalPreview, setUploadedLocalPreview] = useState<string | null>(null);
  const [uploadedObjectKey, setUploadedObjectKey] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const sampleId = searchParams.get("sample");
    const genId = searchParams.get("generationId");
    if (sampleId) {
      const sample = SAMPLE_GLB_ASSETS.find((s) => s.id === sampleId);
      if (sample) {
        setPreviewModel({ url: sample.glbUrl, title: sample.title, isSample: true });
      }
    }
    if (genId) {
      setActiveGenerationId(genId);
    }
  }, [searchParams, setActiveGenerationId, setPreviewModel]);

  const { data: providersData } = useQuery({
    queryKey: ["providers"],
    queryFn: () => providersApi.list(),
    staleTime: 20_000,
    retry: false,
  });

  const aiEngineReachable = providersData?.aiEngineReachable ?? false;

  const allProviders = useMemo(() => {
    return providersData?.providers?.length ? providersData.providers : FALLBACK_PROVIDERS;
  }, [providersData]);

  const filteredProviders = useMemo(() => {
    return allProviders.filter((p) => p.modes.includes(mode));
  }, [allProviders, mode]);

  useEffect(() => {
    const currentValid = filteredProviders.some((p) => p.id === provider);
    if (!currentValid && filteredProviders.length > 0) {
      const preferred = filteredProviders.find((p) => p.available) ?? filteredProviders[0]!;
      setProvider(preferred.id as AiProviderId);
    }
  }, [filteredProviders, provider, setProvider]);

  const selectedProviderMeta =
    filteredProviders.find((p) => p.id === provider) ?? filteredProviders[0] ?? null;

  const { data: activeGenData } = useQuery({
    queryKey: ["generation", activeGenerationId],
    queryFn: () => generationsApi.getById(activeGenerationId!),
    enabled: Boolean(activeGenerationId),
    refetchInterval: (query) => {
      const status = query.state.data?.generation?.status;
      if (!status || ["completed", "failed", "cancelled"].includes(status)) {
        return false;
      }
      return 3000;
    },
  });

  const activeGeneration = activeGenData?.generation ?? null;

  const { data: activeModelData } = useQuery({
    queryKey: ["model", activeGeneration?.model?.id],
    queryFn: () => modelsApi.getById(activeGeneration!.model!.id),
    enabled: Boolean(
      activeGeneration?.status === "completed" && activeGeneration?.model?.id
    ),
  });

  useEffect(() => {
    if (activeModelData?.viewUrl && activeGeneration) {
      setPreviewModel({
        url: activeModelData.viewUrl,
        title: activeGeneration.prompt || "Generated 3D Model",
        isSample: false,
      });
    }
  }, [activeModelData, activeGeneration, setPreviewModel]);

  const handleImageSelect = useCallback(
    async (file: File) => {
      setUploadError(null);
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
        setUploadError("Only PNG, JPG, JPEG, and WEBP images are supported.");
        return;
      }
      if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        setUploadError("Image must be 15 MB or smaller.");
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
          setUploadError(
            `Dimensions (${dims.width}x${dims.height}) must be between ${MIN_IMAGE_DIMENSION}px and ${MAX_IMAGE_DIMENSION}px.`
          );
          return;
        }
        const localUrl = URL.createObjectURL(file);
        setImageDimensions(dims);
        setUploadedLocalPreview(localUrl);
        setDraftImage(file, localUrl);
        setIsUploading(true);
        const uploaded = await uploadsApi.uploadFile(file, dims.width, dims.height);
        setUploadedObjectKey(uploaded.objectKey);
        pushToast({ title: "Image uploaded", variant: "success" });
      } catch (err) {
        setUploadError(extractApiErrorMessage(err, "Failed to upload image"));
        setUploadedObjectKey(null);
      } finally {
        setIsUploading(false);
      }
    },
    [pushToast, setDraftImage]
  );

  const createMutation = useMutation({
    mutationFn: () =>
      generationsApi.create({
        type: mode,
        prompt: prompt.trim() || undefined,
        imageUrl: mode === "image-to-3d" ? uploadedObjectKey ?? undefined : undefined,
        provider,
        quality,
        outputFormat,
        removeBackground,
      }),
    onSuccess: (res) => {
      setFormError(null);
      setActiveGenerationId(res.generationId);
      pushToast({ title: "Generation queued", description: res.generationId, variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["generations"] });
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err, "Failed to queue generation");
      setFormError(msg);
      pushToast({ title: "Generation failed", description: msg, variant: "error" });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => generationsApi.cancel(id),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({
        queryKey: ["generation", res.generation.id],
      });
    },
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => generationsApi.retry(id),
    onSuccess: (res) => {
      setActiveGenerationId(res.generationId);
      void queryClient.invalidateQueries({ queryKey: ["generations"] });
    },
  });

  const handleDownload = async (modelId: string, format: ModelFormat) => {
    try {
      const res = await modelsApi.getDownloadUrl(modelId, format);
      const a = document.createElement("a");
      a.href = res.downloadUrl;
      a.download = res.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      pushToast({
        title: "Download failed",
        description: extractApiErrorMessage(err, "Unable to download model"),
        variant: "error",
      });
    }
  };

  const isRunning =
    activeGeneration !== null &&
    ["queued", "started", "preprocessing", "generating", "postprocessing"].includes(
      activeGeneration.status
    );

  const canSubmit =
    !isUploading &&
    !createMutation.isPending &&
    Boolean(selectedProviderMeta?.available) &&
    (mode === "text-to-3d" ? prompt.trim().length >= 4 : Boolean(uploadedObjectKey));

  const statusOverlay = isRunning
    ? {
        title: activeGeneration?.status ?? "generating",
        subtitle: activeGeneration?.stage || "Running 3D pipeline...",
        isLoading: true,
      }
    : null;

  return (
    <div className="flex flex-1 flex-col lg:flex-row lg:min-h-0 lg:overflow-hidden bg-[#08090B]">
      {/* Prompt Composer Column */}
      <section className="flex flex-col justify-between gap-6 border-b border-white/10 bg-[#0A0B0E] p-5 sm:p-6 lg:w-[440px] lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="space-y-6">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">Create 3D Model</h1>
              <Link
                href="/studio/image-to-3d"
                className="text-[11px] font-medium text-[#A1A1AA] transition-colors hover:text-white"
              >
                Tripo Image-to-3D →
              </Link>
            </div>
            <p className="text-xs font-medium text-[#92978F]">
              Write a prompt or upload an image to generate a textured 3D model.
            </p>
          </div>

          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as GenerationType)}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2 bg-[#121418]">
              <TabsTrigger value="text-to-3d" className="text-xs font-semibold">
                Text-to-3D
              </TabsTrigger>
              <TabsTrigger value="image-to-3d" className="text-xs font-semibold">
                Image-to-3D
              </TabsTrigger>
            </TabsList>

            <TabsContent value="text-to-3d" className="mt-4 space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="studio-prompt" className="text-xs font-semibold text-white">
                    Prompt
                  </Label>
                  <span className="text-[10px] text-[#71776F]">{prompt.length}/1000</span>
                </div>
                <Textarea
                  id="studio-prompt"
                  rows={6}
                  maxLength={1000}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the 3D object, materials, finish, and details..."
                  className="resize-y border-white/15 bg-[#050608] text-xs font-medium leading-relaxed text-white placeholder:text-[#5A605C]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PROMPT_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setPrompt(chip.prompt)}
                    className="rounded-md border border-white/10 bg-[#121418] px-2.5 py-1 text-[11px] font-medium text-[#A1A1AA] transition-colors hover:border-white/25 hover:text-white cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="image-to-3d" className="mt-4 space-y-4">
              <ImageUploader
                previewUrl={uploadedLocalPreview}
                dimensions={imageDimensions}
                error={uploadError}
                isUploading={isUploading}
                onSelectFile={(f) => {
                  if (f) void handleImageSelect(f);
                }}
                onClear={() => {
                  setUploadedLocalPreview(null);
                  setUploadedObjectKey(null);
                  setImageDimensions(null);
                  setDraftImage(null, null);
                  setUploadError(null);
                }}
              />

              <div className="space-y-1.5">
                <Label htmlFor="studio-img-guidance" className="text-xs font-semibold text-white">
                  Guidance (optional)
                </Label>
                <Textarea
                  id="studio-img-guidance"
                  rows={2}
                  maxLength={1000}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Optional surface or material notes..."
                  className="resize-y border-white/15 bg-[#050608] text-xs font-medium text-white placeholder:text-[#5A605C]"
                />
              </div>
            </TabsContent>
          </Tabs>

          {/* Compact Generation Options */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-white">Model</Label>
              <Select value={provider} onValueChange={(v) => setProvider(v as AiProviderId)}>
                <SelectTrigger className="border-white/15 bg-[#050608] text-xs font-medium">
                  <SelectValue placeholder="Select model" />
                </SelectTrigger>
                <SelectContent>
                  {filteredProviders.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-1">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-white">Quality</Label>
                <Select
                  value={quality}
                  onValueChange={(v) => setQuality(v as GenerationQuality)}
                >
                  <SelectTrigger className="border-white/15 bg-[#050608] text-xs font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-white">Format</Label>
                <Select
                  value={outputFormat}
                  onValueChange={(v) => setOutputFormat(v as ModelFormat)}
                >
                  <SelectTrigger className="border-white/15 bg-[#050608] text-xs font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="glb">GLB</SelectItem>
                    <SelectItem value="gltf">GLTF</SelectItem>
                    <SelectItem value="obj">OBJ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {!aiEngineReachable && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[11px] font-medium leading-relaxed text-amber-200">
              AI worker offline — connect the Python AI Engine and Redis to run live generation. You can still inspect sample 3D models on the right.
            </div>
          )}

          {formError && <ErrorState title="Generation Error" message={formError} />}

          <Button
            type="button"
            className="h-10 w-full rounded-lg bg-[#F5F5F0] text-xs font-bold text-[#08090B] hover:bg-white disabled:opacity-50"
            disabled={!canSubmit || isRunning}
            onClick={() => createMutation.mutate()}
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Uploading Image...</span>
              </>
            ) : createMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Queueing...</span>
              </>
            ) : (
              <span>Generate 3D Model</span>
            )}
          </Button>

          {/* Active Job Status */}
          {activeGeneration && (
            <div className="rounded-lg border border-white/10 bg-[#101216] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <GenerationStatusBadge status={activeGeneration.status} />
                <span className="truncate text-[10px] text-[#71776F]">
                  {activeGeneration.stage}
                </span>
              </div>

              {activeGeneration.error && (
                <p className="text-[11px] text-[#EF4444]">{activeGeneration.error.message}</p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {isRunning && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => cancelMutation.mutate(activeGeneration.id)}
                  >
                    <Square className="h-3 w-3" />
                    <span>Cancel</span>
                  </Button>
                )}

                {["failed", "cancelled"].includes(activeGeneration.status) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => retryMutation.mutate(activeGeneration.id)}
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Retry</span>
                  </Button>
                )}

                {activeGeneration.model &&
                  activeGeneration.model.supportedFormats.map((fmt) => (
                    <Button
                      key={fmt}
                      type="button"
                      size="sm"
                      onClick={() => void handleDownload(activeGeneration.model!.id, fmt)}
                    >
                      <Download className="h-3 w-3" />
                      <span>{fmt.toUpperCase()}</span>
                    </Button>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Sample Preview Switcher */}
        <div className="border-t border-white/10 pt-4 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#71776F]">
            Sample Previews
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_GLB_ASSETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() =>
                  setPreviewModel({
                    url: sample.glbUrl,
                    title: sample.title,
                    isSample: true,
                  })
                }
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  previewUrl === sample.glbUrl
                    ? "border-[#A3E635]/60 bg-[#1B2214] text-white"
                    : "border-white/10 bg-[#050608] text-[#92978F] hover:text-white"
                }`}
              >
                {sample.category}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Dominant 3D Preview Viewport */}
      <section className="flex flex-1 flex-col min-h-[420px] lg:min-h-0">
        <ModelViewer
          modelUrl={previewUrl}
          title={previewTitle}
          isSample={previewIsSample}
          emptyTitle="Ready to generate"
          emptyDescription="Enter a prompt or upload a reference image on the left, or select a sample preview."
          statusOverlay={statusOverlay}
        />
      </section>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center bg-[#08090B] text-xs font-medium text-[#92978F]">
          Loading Studio...
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}
