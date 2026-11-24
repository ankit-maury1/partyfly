import mongoose, { Schema, Document, Model } from "mongoose";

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
  rawIp: string;         // actual IP, stored for admin geo lookup
  userAgent: string;
  deviceModel: string;
  browser: string;
  os: string;
  country: string;
  city: string;
  region: string;
  messages: IChatMessage[];
  bookingState: IChatBookingState;
  deletedByUser: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>({
  role: { type: String, enum: ["user", "model"], required: true },
  text: { type: String, required: true, maxlength: 2000 },
  serviceIds: { type: [String], default: undefined },
  timestamp: { type: Date, default: Date.now },
});

const ChatBookingStateSchema = new Schema<IChatBookingState>(
  {
    eventType: { type: String, maxlength: 100 },
    theme: { type: String, maxlength: 150 },
    eventDate: { type: String, maxlength: 100 },
    location: { type: String, maxlength: 150 },
    budget: { type: Number, min: 0 },
    guests: { type: Number, min: 0 },
    name: { type: String, maxlength: 100 },
    phone: { type: String, maxlength: 30 },
    notes: { type: String, maxlength: 300 },
    expiresAt: { type: Date },
  },
  { _id: false }
);

const ChatSessionSchema = new Schema<IChatSession>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    deviceId: { type: String, required: true, index: true },
    title: { type: String, default: "" },
    ipHash: { type: String, default: "" },
    rawIp: { type: String, default: "" },
    userAgent: { type: String, default: "" },
    deviceModel: { type: String, default: "" },
    browser: { type: String, default: "" },
    os: { type: String, default: "" },
    country: { type: String, default: "" },
    city: { type: String, default: "" },
    region: { type: String, default: "" },
    messages: { type: [ChatMessageSchema], default: [] },
    bookingState: { type: ChatBookingStateSchema, default: () => ({}) },
    deletedByUser: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Compound index for admin queries
ChatSessionSchema.index({ createdAt: -1 });
ChatSessionSchema.index({ deviceId: 1, createdAt: -1 });

const ChatSession: Model<IChatSession> =
  mongoose.models.ChatSession ||
  mongoose.model<IChatSession>("ChatSession", ChatSessionSchema);

export default ChatSession;
