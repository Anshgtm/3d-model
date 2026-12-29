import type { NextFunction, Request, Response } from "express";
import {
  createTripoImageTo3dTask,
  deleteTripoTaskRecord,
  getTripoAccountStatus,
  listTripoTasks,
  readTripoCachedModel,
  readTripoInputImage,
  refreshTripoTask,
  TRIPO_MODELS,
} from "../services/tripoService.js";
import { AppError } from "../utils/AppError.js";
import { inspectAndValidateImageBuffer } from "../utils/imageMagic.js";

function parseBooleanField(value: unknown, defaultValue: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase();
    if (lower === "true" || lower === "1") return true;
    if (lower === "false" || lower === "0") return false;
  }
  return defaultValue;
}

export async function getTripoStatus(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = await getTripoAccountStatus();
    res.status(200).json({
      success: true,
      ...status,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTripoTasks(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tasks = await listTripoTasks();
    res.status(200).json({
      success: true,
      tasks,
    });
  } catch (err) {
    next(err);
  }
}

export async function createTripoImageGeneration(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError(400, "FILE_REQUIRED", "Please select an image file from your device.");
    }

    const detected = inspectAndValidateImageBuffer(req.file.buffer);
    const model =
      typeof req.body?.model === "string" && req.body.model.trim().length > 0
        ? req.body.model.trim()
        : TRIPO_MODELS[0]!.id;
    const texture = parseBooleanField(req.body?.texture, true);
    const pbr = texture ? parseBooleanField(req.body?.pbr, true) : false;

    const task = await createTripoImageTo3dTask({
      buffer: req.file.buffer,
      fileName: req.file.originalname || "input.png",
      mimeType: detected.mimeType,
      width: detected.width,
      height: detected.height,
      model,
      texture,
      pbr,
    });

    res.status(202).json({
      success: true,
      task,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTripoTask(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const taskId = String(req.params.taskId ?? "");
    const task = await refreshTripoTask(taskId);
    res.status(200).json({
      success: true,
      task,
    });
  } catch (err) {
    next(err);
  }
}

export async function serveTripoTaskModel(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const taskId = String(req.params.taskId ?? "");
    const buffer = await readTripoCachedModel(taskId);
    const shouldDownload = req.query.download === "1" || req.query.download === "true";

    res.setHeader("Content-Type", "model/gltf-binary");
    res.setHeader("Cache-Control", "public, max-age=3600");
    if (shouldDownload) {
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="meshforge-${taskId.slice(0, 12)}.glb"`
      );
    }
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function serveTripoTaskInput(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const taskId = String(req.params.taskId ?? "");
    const { buffer, mimeType } = await readTripoInputImage(taskId);
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function removeTripoTask(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const taskId = String(req.params.taskId ?? "");
    const deleted = await deleteTripoTaskRecord(taskId);
    if (!deleted) {
      throw new AppError(404, "TASK_NOT_FOUND", "Tripo task not found");
    }
    res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
}
