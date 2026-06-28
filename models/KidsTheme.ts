import mongoose, { Schema, Document, Model } from "mongoose";

export interface IKidsTheme extends Document {
  name: string;
  slug: string;
  icon?: string;
  imageUrl?: string;
  imageDeleteUrl?: string;
  gradient?: string;
  isActive: boolean;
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
      unique: true,
      index: true,
      trim: true,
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
    gradient: {
      type: String,
      default: "from-blue-400 to-cyan-500",
    },
    isActive: {
      type: Boolean,
      default: true,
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
