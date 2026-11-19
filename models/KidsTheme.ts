import mongoose, { Schema, Document, Model } from "mongoose";

export interface IKidsTheme extends Document {
  name: string;
  slug: string;
  icon?: string;
  imageUrl?: string;
  imageDeleteUrl?: string;
  altText?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSize?: number;
  gradient?: string;
  isActive: boolean;
  gender: "boy" | "girl" | "both";
  shortId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const KidsThemeSchema: Schema = new Schema<IKidsTheme>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      trim: true,
      unique: true,
    },
    shortId: {
      type: String,
      unique: true,
      sparse: true,
    },
    icon: {
      type: String,
      default: "",
    },
    imageUrl: {
      type: String,
      default: "",
    },
    imageDeleteUrl: {
      type: String,
      default: "",
    },
    altText: {
      type: String,
      default: "",
      trim: true,
    },
    imageWidth: {
      type: Number,
      min: 1,
    },
    imageHeight: {
      type: Number,
      min: 1,
    },
    imageSize: {
      type: Number,
      min: 0,
    },
    gradient: {
      type: String,
      default: "from-blue-400 to-cyan-500",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    gender: {
      type: String,
      enum: ["boy", "girl", "both"],
      default: "both",
    },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV === "development") {
  delete mongoose.models.KidsTheme;
}

const KidsTheme: Model<IKidsTheme> = mongoose.models.KidsTheme || mongoose.model<IKidsTheme>("KidsTheme", KidsThemeSchema);

export default KidsTheme;
