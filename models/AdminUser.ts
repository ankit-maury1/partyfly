import mongoose, { Schema, Document, Model } from "mongoose";
import { ADMIN_ROLES, DEFAULT_ADMIN_ROLE, type AdminRole } from "@/lib/roles";
import {
  addLeanPiiDecryption,
  createEmailLookup,
  encryptedStringField,
} from "@/lib/pii-encryption";

export interface IFcmToken {
  token: string;
  deviceName?: string;
  updatedAt?: Date;
}

export interface IAdminUser extends Document {
  name: string;
  email: string;
  emailLookup?: string;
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
      ...encryptedStringField(
        "AdminUser.name",
        { required: [true, "Name is required"], trim: true }
      ),
    },
    email: {
      ...encryptedStringField(
        "AdminUser.email",
        { required: [true, "Email is required"], trim: true, lowercase: true }
      ),
    },
    emailLookup: {
      type: String,
      select: false,
    },
    password: {
      type: String,
      default: "",
      // Not required for Google OAuth users
    },
    avatar: {
      ...encryptedStringField("AdminUser.avatar", {
        default: "",
      }),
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
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

AdminUserSchema.pre("save", function () {
  const email = this.get("email");
  if (typeof email !== "string") {
    throw new Error("Admin account email is required for its lookup index");
  }
  this.emailLookup = createEmailLookup(email);
});

AdminUserSchema.index({ emailLookup: 1 }, { unique: true, sparse: true });
addLeanPiiDecryption(AdminUserSchema, [
  { path: "name" },
  { path: "email" },
  { path: "avatar" },
]);

const AdminUser: Model<IAdminUser> =
  mongoose.models.AdminUser ||
  mongoose.model<IAdminUser>("AdminUser", AdminUserSchema);

export default AdminUser;
