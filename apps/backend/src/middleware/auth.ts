import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { isDatabaseConnected } from "../config/db.js";
import { UserModel } from "../models/User.js";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "../services/authService.js";
import { AppError } from "../utils/AppError.js";

export function extractTokenFromRequest(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return null;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = extractTokenFromRequest(req);
  if (!token) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  try {
    const decoded = verifyAuthToken(token);
    if (!mongoose.Types.ObjectId.isValid(decoded.id)) {
      next(new AppError(401, "INVALID_TOKEN", "Invalid authentication token"));
      return;
    }

    if (!isDatabaseConnected()) {
      next(
        new AppError(
          503,
          "DATABASE_UNAVAILABLE",
          "Database connection unavailable while verifying session"
        )
      );
      return;
    }

    const user = await UserModel.findById(decoded.id);
    if (!user) {
      next(new AppError(401, "USER_NOT_FOUND", "Authenticated user no longer exists"));
      return;
    }

    req.authUser = user;
    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      provider: user.provider ?? "local",
    };
    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    const errName = (err as { name?: string } | null)?.name;
    if (errName === "MongooseError" || errName === "MongoNetworkError") {
      next(
        new AppError(
          503,
          "DATABASE_UNAVAILABLE",
          "Database connection error while verifying session"
        )
      );
      return;
    }
    next(new AppError(401, "INVALID_TOKEN", "Session expired or invalid"));
  }
}
