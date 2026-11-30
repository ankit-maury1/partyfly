import mongoose from "mongoose";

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
      type: String,
      required: true,
    },
    subtitle: {
      type: String,
      default: "",
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    whatsappUrl: {
      type: String,
      default: "",
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Compound index for the most common query: unread notifications ordered by date
NotificationSchema.index({ isRead: 1, createdAt: -1 });

// Auto-delete read notifications after 30 days
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export default mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
