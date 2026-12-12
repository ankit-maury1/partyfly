import mongoose from "mongoose";
import {
  addLeanPiiDecryption,
  decryptPiiJson,
  encryptPiiJson,
  encryptedStringField,
} from "@/lib/pii-encryption";

export type NotificationType = "booking" | "contact" | "chat";

export interface INotification extends mongoose.Document {
  type: NotificationType;
  title: string;
  subtitle: string;
  /** Full snapshot of the form data at submission time */
  data: Record<string, any>;
  /** WhatsApp URL pre-filled with all details */
  whatsappUrl: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new mongoose.Schema<INotification>(
  {
    type: {
      type: String,
      enum: ["booking", "contact", "chat"],
      required: true,
      index: true,
    },
    title: {
      ...encryptedStringField("Notification.title", {
        required: true,
      }),
    },
    subtitle: {
      type: String,
      default: "",
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
      set(value: unknown) {
        return encryptPiiJson(value, "Notification.data");
      },
      get(value: unknown) {
        return decryptPiiJson(value, "Notification.data");
      },
    },
    whatsappUrl: {
      ...encryptedStringField("Notification.whatsappUrl", {
        default: "",
      }),
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

addLeanPiiDecryption(NotificationSchema, [
  { path: "title" },
  { path: "data", kind: "json" },
  { path: "whatsappUrl" },
]);

// Compound index for the most common query: unread notifications ordered by date
NotificationSchema.index({ isRead: 1, createdAt: -1 });

// Auto-delete read notifications after 30 days
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export default mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
