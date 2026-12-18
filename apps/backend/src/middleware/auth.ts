import type { NextFunction, Request, Response } from "express";
import { isDatabaseConnected } from "../config/db.js";
import { env } from "../config/env.js";
import { UserModel } from "../models/User.js";
import type { AuthenticatedUser } from "../types/express.js";

export const DEFAULT_LOCAL_USER: AuthenticatedUser = {
  id: "000000000000000000000001",
  email: "local@meshforge.app",
  role: "user",
  provider: "local",
};

let localUserEnsured = false;

export async function ensureDefaultLocalUser(): Promise<void> {
  if (localUserEnsured || env.NODE_ENV === "test" || !isDatabaseConnected()) {
    return;
  }

  await UserModel.findByIdAndUpdate(
    DEFAULT_LOCAL_USER.id,
    {
      $setOnInsert: {
        name: "Local Studio User",
        email: DEFAULT_LOCAL_USER.email,
        provider: "local",
        providers: ["local"],
        emailVerified: true,
        credits: 100000,
        role: "user",
      },
    },
    { upsert: true, new: true }
  );

  localUserEnsured = true;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    await ensureDefaultLocalUser();
    req.user = DEFAULT_LOCAL_USER;
    next();
  } catch (err) {
    next(err);
  }
}
