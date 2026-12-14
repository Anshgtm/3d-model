import type { NextFunction, Request, Response } from "express";
import { env, getAllowedOrigins } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

/**
 * Verifies Origin / Referer on state-changing requests sent by browsers
 * to mitigate cross-site request forgery alongside SameSite auth cookies.
 */
export function csrfOriginProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  // Requests authenticating via explicit Bearer header are not vulnerable to ambient cookie CSRF
  if (req.headers.authorization?.startsWith("Bearer ")) {
    next();
    return;
  }

  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;
  const candidate = typeof originHeader === "string" ? originHeader : refererHeader;

  if (!candidate) {
    next();
    return;
  }

  const requestOrigin = normalizeOrigin(candidate);
  const allowed = new Set<string>(
    getAllowedOrigins(env)
      .map((origin) => normalizeOrigin(origin))
      .filter((origin): origin is string => Boolean(origin))
  );

  if (env.BACKEND_PUBLIC_URL) {
    const backendOrigin = normalizeOrigin(env.BACKEND_PUBLIC_URL);
    if (backendOrigin) allowed.add(backendOrigin);
  }

  if (!requestOrigin || !allowed.has(requestOrigin)) {
    next(new AppError(403, "CSRF_ORIGIN_MISMATCH", "Cross-site request origin is not permitted"));
    return;
  }

  next();
}
