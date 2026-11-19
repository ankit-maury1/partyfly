import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICategory extends Document {
  name: string;
  slug: string;
  icon?: string;
  imageUrl?: string;
  imageDeleteUrl?: string;
  description?: string;
  gradient?: string;
  count: number;
  order: number;
  isActive: boolean;
  shortId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema: Schema = new Schema<ICategory>(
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
    description: {
      type: String,
      default: "",
    },
    gradient: {
      type: String,
      default: "from-gray-500 to-gray-700",
    },
    count: {
      type: Number,
      default: 0,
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
  delete mongoose.models.Category;
}

const Category: Model<ICategory> = mongoose.models.Category || mongoose.model<ICategory>("Category", CategorySchema);

export default Category;
