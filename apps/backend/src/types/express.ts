import type { AuthProvider } from "@platform/shared-types";
import type { IUser } from "../models/User.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: "user" | "admin";
  provider?: AuthProvider;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends AuthenticatedUser {}
  }
}

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthenticatedUser;
    authUser?: IUser;
  }
}
