import mongoose, { Schema, Document, Model } from "mongoose";
import {
  addLeanPiiDecryption,
  encryptedStringField,
} from "@/lib/pii-encryption";

export interface IChatMessage {
  role: "user" | "model";
  text: string;
  serviceIds?: string[]; // IDs of services recommended in this turn
  timestamp: Date;
}

export interface IChatBookingState {
  eventType?: string;
  theme?: string;
  eventDate?: string;
  location?: string;
  budget?: number;
  guests?: number;
  name?: string;
  phone?: string;
  notes?: string;
  expiresAt?: Date;
}

export interface IChatSession extends Document {
  sessionId: string;
  deviceId: string;
  title: string;
  ipHash: string;        // SHA-256 hash of IP for privacy
  rawIp: string;         // legacy field; new requests do not persist raw IPs
  userAgent: string;
  deviceModel: string;
  browser: string;
  os: string;
  country: string;
  city: string;
  region: string;
  messages: IChatMessage[];
  bookingState: IChatBookingState;
  leadHandedOffAt?: Date;
  leadHandOffStatus?: "pending" | "sent" | "failed";
  deletedByUser: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>({
  role: { type: String, enum: ["user", "model"], required: true },
  text: encryptedStringField("ChatSession.messages.text", {
    required: true,
    maxlength: 2000,
  }),
  serviceIds: { type: [String], default: undefined },
  timestamp: { type: Date, default: Date.now },
});

const ChatBookingStateSchema = new Schema<IChatBookingState>(
  {
    eventType: { type: String, maxlength: 100 },
    theme: { type: String, maxlength: 150 },
    eventDate: { type: String, maxlength: 100 },
    budget: { type: Number, min: 0 },
    guests: { type: Number, min: 0 },
    name: encryptedStringField("ChatSession.bookingState.name", {
      maxlength: 100,
    }),
    phone: encryptedStringField("ChatSession.bookingState.phone", {
      maxlength: 30,
    }),
    location: encryptedStringField("ChatSession.bookingState.location", {
      maxlength: 150,
    }),
    notes: encryptedStringField("ChatSession.bookingState.notes", {
      maxlength: 300,
    }),
    expiresAt: { type: Date },
  },
  { _id: false }
);

const ChatSessionSchema = new Schema<IChatSession>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    deviceId: { type: String, required: true, index: true },
    title: encryptedStringField("ChatSession.title", { default: "" }),
    ipHash: encryptedStringField("ChatSession.ipHash", { default: "" }),
    rawIp: encryptedStringField("ChatSession.rawIp", { default: "" }),
    userAgent: encryptedStringField("ChatSession.userAgent", { default: "" }),
    deviceModel: encryptedStringField("ChatSession.deviceModel", { default: "" }),
    browser: encryptedStringField("ChatSession.browser", { default: "" }),
    os: encryptedStringField("ChatSession.os", { default: "" }),
    country: encryptedStringField("ChatSession.country", { default: "" }),
    city: encryptedStringField("ChatSession.city", { default: "" }),
    region: encryptedStringField("ChatSession.region", { default: "" }),
    messages: { type: [ChatMessageSchema], default: [] },
    bookingState: { type: ChatBookingStateSchema, default: () => ({}) },
    leadHandedOffAt: { type: Date, default: null },
    leadHandOffStatus: {
      type: String,
      enum: ["pending", "sent", "failed"],
      default: undefined,
    },
    deletedByUser: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

addLeanPiiDecryption(ChatSessionSchema, [
  { path: "title" },
  { path: "ipHash" },
  { path: "rawIp" },
  { path: "userAgent" },
  { path: "deviceModel" },
  { path: "browser" },
  { path: "os" },
  { path: "country" },
  { path: "city" },
  { path: "region" },
  { path: "messages.text" },
  { path: "bookingState.name" },
  { path: "bookingState.phone" },
  { path: "bookingState.location" },
  { path: "bookingState.notes" },
]);

// Compound index for admin queries
ChatSessionSchema.index({ createdAt: -1 });
ChatSessionSchema.index({ deviceId: 1, createdAt: -1 });
const retentionDays = Number(process.env.CHAT_RETENTION_DAYS || 90);
const retentionSeconds =
  Number.isFinite(retentionDays) && retentionDays > 0
    ? Math.floor(retentionDays * 24 * 60 * 60)
    : 90 * 24 * 60 * 60;

ChatSessionSchema.index(
  { updatedAt: 1 },
  { expireAfterSeconds: retentionSeconds }
);

const ChatSession: Model<IChatSession> =
  mongoose.models.ChatSession ||
  mongoose.model<IChatSession>("ChatSession", ChatSessionSchema);

export default ChatSession;
