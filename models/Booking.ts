import mongoose from "mongoose";

// Sub-document: snapshot of the service at time of booking
export interface IServiceSnapshot {
  title: string;
  slug: string;
  shortId?: string;
  imageUrl: string;
  priceActual: number;
  priceDiscounted: number;
  category: string[];
  location: string;
  duration: string;
  features: string[];
}

export interface IBooking extends mongoose.Document {
  bookingReference?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress?: string;
  bookingDate: Date;
  bookingTime: string;
  message?: string;
  serviceId: mongoose.Schema.Types.ObjectId;
  serviceName: string;
  serviceSnapshot: IServiceSnapshot;
  status: "Pending" | "Confirmed" | "Cancelled";
  isDeleted: boolean;
  deletedAt?: Date | null;
  deletedBy?: string | null;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSnapshotSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true },
    shortId: { type: String },
    imageUrl: { type: String, default: "" },
    priceActual: { type: Number, required: true },
    priceDiscounted: { type: Number, required: true },
    category: { type: [String], default: [] },
    location: { type: String, default: "" },
    duration: { type: String, default: "" },
    features: { type: [String], default: [] },
  },
  { _id: false }
);

const BookingSchema = new mongoose.Schema(
  {
    bookingReference: {
      type: String,
      required: false,
    },
    customerName: {
      type: String,
      required: [true, "Customer name is required"],
    },
    customerPhone: {
      type: String,
      required: [true, "Customer phone is required"],
    },
    customerEmail: {
      type: String,
      required: [true, "Customer email is required"],
    },
    customerAddress: {
      type: String,
      default: "",
    },
    bookingDate: {
      type: Date,
      required: [true, "Booking date is required"],
    },
    bookingTime: {
      type: String,
      required: [true, "Booking time is required"],
    },
    message: {
      type: String,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service ID is required"],
    },
    serviceName: {
      type: String,
      required: [true, "Service name is required"],
    },
    serviceSnapshot: {
      type: ServiceSnapshotSchema,
    },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Cancelled"],
      default: "Pending",
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: String,
      default: null,
    },
    cancellationReason: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

BookingSchema.index({ bookingReference: 1 }, { unique: true, sparse: true });

// Auto-purge recycle bin entries after 30 days
BookingSchema.index(
  { deletedAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60, partialFilterExpression: { isDeleted: true } }
);

export default mongoose.models.Booking ||
  mongoose.model<IBooking>("Booking", BookingSchema);
