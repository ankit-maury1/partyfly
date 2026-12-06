import mongoose, { Schema, Document, Model } from "mongoose";
import { ADMIN_ROLES, DEFAULT_ADMIN_ROLE, type AdminRole } from "@/lib/roles";

export interface IFcmToken {
  token: string;
  deviceName?: string;
  updatedAt?: Date;
}

export interface IAdminUser extends Document {
  name: string;
  email: string;
  password: string;
  avatar: string;
  provider: "email" | "google";
  role: AdminRole;
  isActive: boolean;
  lastLogin: Date | null;
  fcmTokens?: IFcmToken[];
  createdAt: Date;
  updatedAt: Date;
}

const AdminUserSchema: Schema = new Schema<IAdminUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      default: "",
      // Not required for Google OAuth users
    },
    avatar: {
      type: String,
      default: "",
    },
    provider: {
      type: String,
      enum: ["email", "google"],
      default: "email",
    },
    role: {
      type: String,
      enum: ADMIN_ROLES,
      default: DEFAULT_ADMIN_ROLE,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    fcmTokens: [
      {
        token: { type: String, required: true },
        deviceName: { type: String, default: "" },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const AdminUser: Model<IAdminUser> =
  mongoose.models.AdminUser ||
  mongoose.model<IAdminUser>("AdminUser", AdminUserSchema);

export default AdminUser;
