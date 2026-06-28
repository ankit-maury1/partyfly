import mongoose, { Schema, Document, Model } from "mongoose";

export interface IHeroImage extends Document {
  title: string;
  url: string;
  imageDeleteUrl?: string;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const HeroImageSchema: Schema = new Schema<IHeroImage>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    url: {
      type: String,
      required: [true, "Image URL is required"],
    },
    imageDeleteUrl: {
      type: String,
      default: "",
    },
    order: {
      type: Number,
      default: 0,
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
  delete mongoose.models.HeroImage;
}

const HeroImage: Model<IHeroImage> = mongoose.models.HeroImage || mongoose.model<IHeroImage>("HeroImage", HeroImageSchema);

export default HeroImage;
