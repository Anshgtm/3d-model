import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { isDatabaseConnected } from "./config/db.js";
import { getAllowedOrigins, env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { configureGooglePassport, passport } from "./config/passport.js";
import { csrfOriginProtection } from "./middleware/csrf.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { apiRateLimiter } from "./middleware/rateLimiter.js";
import { authRouter } from "./routes/authRoutes.js";
import { generationsRouter } from "./routes/generationsRoutes.js";
import { modelsRouter } from "./routes/modelsRoutes.js";
import { projectsRouter } from "./routes/projectsRoutes.js";
import { providersRouter } from "./routes/providersRoutes.js";
import { uploadsRouter } from "./routes/uploadsRoutes.js";

export function createApp(): Express {
  const app = express();

  configureGooglePassport();

  app.set("trust proxy", 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );
  app.use(
    cors({
      origin: getAllowedOrigins(env),
      credentials: true,
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(passport.initialize());
  app.use("/api", csrfOriginProtection);

  if (env.NODE_ENV !== "test") {
    app.use(pinoHttp({ logger }));
  }

  app.use("/api", apiRateLimiter);

  app.get("/api/health", (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      service: "backend",
      status: "ok",
      database: isDatabaseConnected() ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/providers", providersRouter);
  app.use("/api/uploads", uploadsRouter);
  app.use("/api/projects", projectsRouter);
  app.use("/api/generations", generationsRouter);
  app.use("/api/models", modelsRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Requested endpoint was not found",
      },
    });
  });

  app.use(errorHandler);

  return app;
}
