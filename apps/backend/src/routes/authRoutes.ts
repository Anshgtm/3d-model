import { Router } from "express";
import {
  authProvidersStatus,
  forgotPassword,
  googleAuthCallback,
  googleAuthStart,
  login,
  logout,
  me,
  register,
  resetPassword,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { authRateLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@platform/shared-validation";

export const authRouter = Router();

authRouter.get("/providers", authProvidersStatus);
authRouter.get("/google", authRateLimiter, googleAuthStart);
authRouter.get("/google/callback", authRateLimiter, googleAuthCallback);

authRouter.post("/register", authRateLimiter, validateBody(registerSchema), register);
authRouter.post("/login", authRateLimiter, validateBody(loginSchema), login);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, me);
authRouter.post(
  "/forgot-password",
  authRateLimiter,
  validateBody(forgotPasswordSchema),
  forgotPassword
);
authRouter.post(
  "/reset-password",
  authRateLimiter,
  validateBody(resetPasswordSchema),
  resetPassword
);
