import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AppError } from "../utils/AppError.js";

export interface TripoModelOption {
  id: string;
  label: string;
  description: string;
  tier: string;
}

export const TRIPO_MODELS: TripoModelOption[] = [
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

const ALLOWED_MODEL_IDS = new Set(TRIPO_MODELS.map((m) => m.id));
const SAFE_TASK_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

export type TripoTaskStatus =
  | "queued"
  | "running"
  | "success"
  | "failed"
  | "cancelled"
  | "banned"
  | "expired"
  | "unknown";

export interface TripoTaskRecord {
  taskId: string;
  model: string;
  texture: boolean;
  pbr: boolean;
  status: TripoTaskStatus;
  progress: number;
  fileName: string;
  fileSize: number;
  width: number;
  height: number;
  mimeType: string;
  inputExt: string;
  remoteModelUrl: string | null;
  remotePreviewUrl: string | null;
  localModelCached: boolean;
  localPreviewCached: boolean;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface TripoStatusSummary {
  configured: boolean;
  reachable: boolean;
  baseUrl: string;
  balance: number | null;
  frozen: number | null;
  currency: string | null;
  balanceAmount: string | null;
  models: TripoModelOption[];
  error: string | null;
}

interface TripoApiEnvelope<T> {
  code?: number;
  message?: string;
  data?: T;
}

function getTripoRootDir(): string {
  return path.resolve(process.cwd(), "../../", env.LOCAL_STORAGE_DIR, "tripo");
}

function getTasksIndexPath(): string {
  return path.join(getTripoRootDir(), "tasks.json");
}

function assertSafeTaskId(taskId: string): string {
  if (!SAFE_TASK_ID_RE.test(taskId)) {
    throw new AppError(400, "INVALID_TASK_ID", "Invalid Tripo task ID format");
  }
  return taskId;
}

export function getTripoTaskDir(taskId: string): string {
  return path.join(getTripoRootDir(), assertSafeTaskId(taskId));
}

export function isTripoConfigured(): boolean {
  return env.TRIPO_API_KEY.trim().length > 0;
}

function getAuthHeaders(): Record<string, string> {
  const key = env.TRIPO_API_KEY.trim();
  if (!key) {
    throw new AppError(
      503,
      "TRIPO_NOT_CONFIGURED",
      "TRIPO_API_KEY is missing in your .env file. Add your Tripo API key and restart the backend."
    );
  }
  return {
    Authorization: `Bearer ${key}`,
  };
}

function normalizeStatus(raw: unknown): TripoTaskStatus {
  const s = String(raw ?? "").toLowerCase();
  if (
    s === "queued" ||
    s === "running" ||
    s === "success" ||
    s === "failed" ||
    s === "cancelled" ||
    s === "banned" ||
    s === "expired"
  ) {
    return s;
  }
  return "unknown";
}

function extractRemoteModelUrl(output: Record<string, unknown> | null | undefined): string | null {
  if (!output) return null;
  const candidates = [
    output.model_url,
    output.pbr_model,
    output.model,
    output.base_model,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && /^https?:\/\//i.test(candidate)) {
      return candidate;
    }
    if (candidate && typeof candidate === "object" && "url" in candidate) {
      const urlVal = (candidate as { url?: unknown }).url;
      if (typeof urlVal === "string" && /^https?:\/\//i.test(urlVal)) {
        return urlVal;
      }
    }
  }
  return null;
}

function extractRemotePreviewUrl(output: Record<string, unknown> | null | undefined): string | null {
  if (!output) return null;
  const candidates = [output.rendered_image_url, output.rendered_image, output.preview_url];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && /^https?:\/\//i.test(candidate)) {
      return candidate;
    }
  }
  return null;
}

async function readTasksIndex(): Promise<TripoTaskRecord[]> {
  try {
    const raw = await fs.readFile(getTasksIndexPath(), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as TripoTaskRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeTasksIndex(tasks: TripoTaskRecord[]): Promise<void> {
  const root = getTripoRootDir();
  await fs.mkdir(root, { recursive: true });
  const target = getTasksIndexPath();
  const tmp = `${target}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(tasks, null, 2), "utf8");
  await fs.rename(tmp, target);
}

async function upsertTaskRecord(record: TripoTaskRecord): Promise<void> {
  const tasks = await readTasksIndex();
  const idx = tasks.findIndex((t) => t.taskId === record.taskId);
  if (idx >= 0) {
    tasks[idx] = record;
  } else {
    tasks.unshift(record);
  }
  await writeTasksIndex(tasks.slice(0, 50));
}

export async function listTripoTasks(): Promise<TripoTaskRecord[]> {
  return readTasksIndex();
}

export async function getStoredTripoTask(taskId: string): Promise<TripoTaskRecord | null> {
  const safeId = assertSafeTaskId(taskId);
  const tasks = await readTasksIndex();
  return tasks.find((t) => t.taskId === safeId) ?? null;
}

export async function deleteTripoTaskRecord(taskId: string): Promise<boolean> {
  const safeId = assertSafeTaskId(taskId);
  const tasks = await readTasksIndex();
  const next = tasks.filter((t) => t.taskId !== safeId);
  if (next.length === tasks.length) return false;
  await writeTasksIndex(next);
  await fs.rm(getTripoTaskDir(safeId), { recursive: true, force: true }).catch(() => undefined);
  return true;
}

export async function getTripoAccountStatus(): Promise<TripoStatusSummary> {
  const configured = isTripoConfigured();
  if (!configured) {
    return {
      configured: false,
      reachable: false,
      baseUrl: env.TRIPO_API_BASE_URL,
      balance: null,
      frozen: null,
      currency: null,
      balanceAmount: null,
      models: TRIPO_MODELS,
      error: "TRIPO_API_KEY is not set in .env",
    };
  }

  try {
    const response = await fetch(`${env.TRIPO_API_BASE_URL}/account/balance`, {
      method: "GET",
      headers: getAuthHeaders(),
      signal: AbortSignal.timeout(8000),
    });

    const json = (await response.json().catch(() => ({}))) as TripoApiEnvelope<{
      balance?: number;
      frozen?: number;
      currency?: string;
      balance_amount?: string;
    }>;

    if (!response.ok || (typeof json.code === "number" && json.code !== 0)) {
      return {
        configured: true,
        reachable: false,
        baseUrl: env.TRIPO_API_BASE_URL,
        balance: null,
        frozen: null,
        currency: null,
        balanceAmount: null,
        models: TRIPO_MODELS,
        error: json.message || `Tripo API returned HTTP ${response.status}`,
      };
    }

    return {
      configured: true,
      reachable: true,
      baseUrl: env.TRIPO_API_BASE_URL,
      balance: typeof json.data?.balance === "number" ? json.data.balance : null,
      frozen: typeof json.data?.frozen === "number" ? json.data.frozen : null,
      currency: typeof json.data?.currency === "string" ? json.data.currency : null,
      balanceAmount:
        typeof json.data?.balance_amount === "string" ? json.data.balance_amount : null,
      models: TRIPO_MODELS,
      error: null,
    };
  } catch (err) {
    logger.warn({ err }, "Failed to reach Tripo account balance endpoint");
    return {
      configured: true,
      reachable: false,
      baseUrl: env.TRIPO_API_BASE_URL,
      balance: null,
      frozen: null,
      currency: null,
      balanceAmount: null,
      models: TRIPO_MODELS,
      error: err instanceof Error ? err.message : "Could not reach Tripo API",
    };
  }
}

export async function uploadImageToTripo(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
}): Promise<string> {
  const form = new FormData();
  const safeName = path.basename(params.fileName).replace(/[^a-zA-Z0-9._-]/g, "_") || "input.png";
  const blob = new Blob([new Uint8Array(params.buffer)], { type: params.mimeType });
  form.append("file", blob, safeName);

  const response = await fetch(`${env.TRIPO_API_BASE_URL}/files`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: form,
    signal: AbortSignal.timeout(30_000),
  });

  const json = (await response.json().catch(() => ({}))) as TripoApiEnvelope<{
    file_token?: string;
  }>;

  if (!response.ok || (typeof json.code === "number" && json.code !== 0) || !json.data?.file_token) {
    throw new AppError(
      response.status >= 400 && response.status < 600 ? response.status : 502,
      "TRIPO_UPLOAD_FAILED",
      json.message || `Tripo image upload failed (HTTP ${response.status})`
    );
  }

  return json.data.file_token;
}

export async function createTripoImageTo3dTask(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  width: number;
  height: number;
  model: string;
  texture: boolean;
  pbr: boolean;
}): Promise<TripoTaskRecord> {
  const model = ALLOWED_MODEL_IDS.has(params.model) ? params.model : TRIPO_MODELS[0]!.id;
  const fileToken = await uploadImageToTripo({
    buffer: params.buffer,
    fileName: params.fileName,
    mimeType: params.mimeType,
  });

  const response = await fetch(`${env.TRIPO_API_BASE_URL}/generation/image-to-model`, {
    method: "POST",
    headers: {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: fileToken,
      model,
      texture: params.texture,
      pbr: params.pbr,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  const json = (await response.json().catch(() => ({}))) as TripoApiEnvelope<{
    task_id?: string;
  }>;

  if (!response.ok || (typeof json.code === "number" && json.code !== 0) || !json.data?.task_id) {
    throw new AppError(
      response.status >= 400 && response.status < 600 ? response.status : 502,
      "TRIPO_TASK_CREATE_FAILED",
      json.message || `Tripo image-to-model task failed (HTTP ${response.status})`
    );
  }

  const taskId = assertSafeTaskId(json.data.task_id);
  const ext =
    params.mimeType === "image/png"
      ? ".png"
      : params.mimeType === "image/webp"
        ? ".webp"
        : ".jpg";

  const taskDir = getTripoTaskDir(taskId);
  await fs.mkdir(taskDir, { recursive: true });
  await fs.writeFile(path.join(taskDir, `input${ext}`), params.buffer);

  const now = new Date().toISOString();
  const record: TripoTaskRecord = {
    taskId,
    model,
    texture: params.texture,
    pbr: params.pbr,
    status: "queued",
    progress: 0,
    fileName: path.basename(params.fileName),
    fileSize: params.buffer.length,
    width: params.width,
    height: params.height,
    mimeType: params.mimeType,
    inputExt: ext,
    remoteModelUrl: null,
    remotePreviewUrl: null,
    localModelCached: false,
    localPreviewCached: false,
    errorMessage: null,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  };

  await upsertTaskRecord(record);
  return record;
}

async function cacheRemoteFile(url: string, targetPath: string): Promise<boolean> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) return false;
    const arrayBuffer = await res.arrayBuffer();
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, Buffer.from(arrayBuffer));
    return true;
  } catch (err) {
    logger.warn({ err, targetPath }, "Failed to cache Tripo remote output locally");
    return false;
  }
}

export async function refreshTripoTask(taskId: string): Promise<TripoTaskRecord> {
  const safeId = assertSafeTaskId(taskId);
  const existing = await getStoredTripoTask(safeId);

  if (
    existing &&
    existing.status === "success" &&
    existing.localModelCached
  ) {
    return existing;
  }

  const response = await fetch(`${env.TRIPO_API_BASE_URL}/tasks/${encodeURIComponent(safeId)}`, {
    method: "GET",
    headers: getAuthHeaders(),
    signal: AbortSignal.timeout(15_000),
  });

  const json = (await response.json().catch(() => ({}))) as TripoApiEnvelope<{
    task_id?: string;
    status?: string;
    progress?: number;
    error_msg?: string;
    message?: string;
    output?: Record<string, unknown>;
    completed_at?: string;
  }>;

  if (!response.ok || (typeof json.code === "number" && json.code !== 0) || !json.data) {
    throw new AppError(
      response.status >= 400 && response.status < 600 ? response.status : 502,
      "TRIPO_TASK_STATUS_FAILED",
      json.message || `Tripo task status failed (HTTP ${response.status})`
    );
  }

  const status = normalizeStatus(json.data.status);
  const progress =
    typeof json.data.progress === "number"
      ? Math.max(0, Math.min(100, Math.round(json.data.progress)))
      : status === "success"
        ? 100
        : existing?.progress ?? 0;

  const remoteModelUrl = extractRemoteModelUrl(json.data.output) ?? existing?.remoteModelUrl ?? null;
  const remotePreviewUrl =
    extractRemotePreviewUrl(json.data.output) ?? existing?.remotePreviewUrl ?? null;

  const taskDir = getTripoTaskDir(safeId);
  let localModelCached = existing?.localModelCached ?? false;
  let localPreviewCached = existing?.localPreviewCached ?? false;

  if (status === "success" && remoteModelUrl && !localModelCached) {
    localModelCached = await cacheRemoteFile(remoteModelUrl, path.join(taskDir, "model.glb"));
  }
  if (status === "success" && remotePreviewUrl && !localPreviewCached) {
    localPreviewCached = await cacheRemoteFile(remotePreviewUrl, path.join(taskDir, "preview.png"));
  }

  const now = new Date().toISOString();
  const isFailed =
    status === "failed" || status === "cancelled" || status === "banned" || status === "expired";

  const updated: TripoTaskRecord = {
    taskId: safeId,
    model: existing?.model ?? TRIPO_MODELS[0]!.id,
    texture: existing?.texture ?? true,
    pbr: existing?.pbr ?? true,
    status,
    progress,
    fileName: existing?.fileName ?? "image.png",
    fileSize: existing?.fileSize ?? 0,
    width: existing?.width ?? 0,
    height: existing?.height ?? 0,
    mimeType: existing?.mimeType ?? "image/png",
    inputExt: existing?.inputExt ?? ".png",
    remoteModelUrl,
    remotePreviewUrl,
    localModelCached,
    localPreviewCached,
    errorMessage: isFailed
      ? json.data.error_msg || json.data.message || `Task ended with status: ${status}`
      : null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    completedAt:
      status === "success" || isFailed
        ? existing?.completedAt ?? json.data.completed_at ?? now
        : null,
  };

  await upsertTaskRecord(updated);
  return updated;
}

export async function readTripoCachedModel(taskId: string): Promise<Buffer> {
  const safeId = assertSafeTaskId(taskId);
  const modelPath = path.join(getTripoTaskDir(safeId), "model.glb");
  try {
    return await fs.readFile(modelPath);
  } catch {
    const task = await refreshTripoTask(safeId);
    if (task.localModelCached) {
      return fs.readFile(modelPath);
    }
    throw new AppError(404, "MODEL_NOT_READY", "Generated 3D model is not yet cached locally");
  }
}

export async function readTripoInputImage(
  taskId: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  const task = await getStoredTripoTask(taskId);
  if (!task) {
    throw new AppError(404, "TASK_NOT_FOUND", "Tripo task not found");
  }
  const inputPath = path.join(getTripoTaskDir(task.taskId), `input${task.inputExt}`);
  const buffer = await fs.readFile(inputPath);
  return { buffer, mimeType: task.mimeType || "image/png" };
}
