import { Router } from "express";
import multer from "multer";
import { MAX_IMAGE_UPLOAD_BYTES } from "@platform/shared-validation";
import {
  createTripoImageGeneration,
  getTripoStatus,
  getTripoTask,
  getTripoTasks,
  removeTripoTask,
  serveTripoTaskInput,
  serveTripoTaskModel,
} from "../controllers/tripoController.js";
import { generationRateLimiter } from "../middleware/rateLimiter.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_UPLOAD_BYTES,
    files: 1,
  },
});

export const tripoRouter = Router();

tripoRouter.get("/status", getTripoStatus);
tripoRouter.get("/tasks", getTripoTasks);
tripoRouter.post(
  "/image-to-3d",
  generationRateLimiter,
  upload.single("file"),
  createTripoImageGeneration
);
tripoRouter.get("/tasks/:taskId", getTripoTask);
tripoRouter.get("/tasks/:taskId/model", serveTripoTaskModel);
tripoRouter.get("/tasks/:taskId/input", serveTripoTaskInput);
tripoRouter.delete("/tasks/:taskId", removeTripoTask);
