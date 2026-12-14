import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { AuthProvider } from "@platform/shared-types";

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash?: string | null;
  googleId?: string;
  avatar: string | null;
  provider: AuthProvider;
  providers: AuthProvider[];
  emailVerified: boolean;
  credits: number;
  role: "user" | "admin";
  resetPasswordTokenHash: string | null;
  resetPasswordExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: false, default: null, select: false },
    googleId: { type: String, trim: true, default: undefined },
    avatar: { type: String, default: null },
    provider: { type: String, enum: ["local", "google"], required: true, default: "local" },
    providers: {
      type: [String],
      enum: ["local", "google"],
      default: ["local"],
    },
    emailVerified: { type: Boolean, required: true, default: false },
    credits: { type: Number, required: true, default: 100, min: 0 },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    resetPasswordTokenHash: { type: String, default: null, select: false },
    resetPasswordExpiresAt: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

// Unique sparse index allows multiple local users (where googleId is undefined) without collisions
userSchema.index({ googleId: 1 }, { unique: true, sparse: true });

export const UserModel: Model<IUser> =
  mongoose.models.User ?? mongoose.model<IUser>("User", userSchema);
