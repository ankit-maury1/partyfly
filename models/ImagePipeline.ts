import mongoose, { Schema, Document, Model } from "mongoose";

export type PipelineStatus = "PENDING" | "UPLOADED" | "GEMINI_DONE" | "COMPLETED" | "REJECTED";

export interface IImagePipeline extends Document {
  fileName: string;
  status: PipelineStatus;
  imageUrl?: string;
  previewUrl?: string;
  imageDeleteUrl?: string;
  gemini?: {
    title: string;
    description: string;
    features: string[];
  };
  categories: string[];
  kidsThemes: string[];
  priceActual: number;
  priceDiscounted: number;
  location: string;
  duration: string;
  serviceId?: mongoose.Types.ObjectId | string;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ImagePipelineSchema: Schema = new Schema<IImagePipeline>(
  {
    fileName: {
      type: String,
      required: [true, "File name is required"],
      unique: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "UPLOADED", "GEMINI_DONE", "COMPLETED", "REJECTED"],
      default: "UPLOADED",
      index: true,
    },
    imageUrl: {
      type: String,
      default: "",
    },
    previewUrl: {
      type: String,
      default: "",
    },
    imageDeleteUrl: {
      type: String,
      default: "",
    },
    gemini: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      features: { type: [String], default: [] },
    },
    categories: {
      type: [String],
      default: ["Birthday"],
    },
    kidsThemes: {
      type: [String],
      default: [],
    },
    priceActual: {
      type: Number,
      default: 7000,
    },
    priceDiscounted: {
      type: Number,
      default: 6000,
    },
    location: {
      type: String,
      default: "Kolkata",
    },
    duration: {
      type: String,
      default: "3-4 hours",
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      default: null,
    },
    error: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV === "development") {
  delete mongoose.models.ImagePipeline;
}

const ImagePipeline: Model<IImagePipeline> =
  mongoose.models.ImagePipeline || mongoose.model<IImagePipeline>("ImagePipeline", ImagePipelineSchema);

export default ImagePipeline;
