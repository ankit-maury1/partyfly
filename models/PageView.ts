import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPageView extends Document {
  path: string;
  serviceId: mongoose.Types.ObjectId | null;
  categorySlug: string;
  themeSlug: string;
  referrer: string;
  userAgent: string;
  createdAt: Date;
}

const PageViewSchema: Schema = new Schema<IPageView>(
  {
    path: {
      type: String,
      required: [true, "Path is required"],
      index: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      default: null,
    },
    categorySlug: {
      type: String,
      default: "",
      index: true,
    },
    themeSlug: {
      type: String,
      default: "",
      index: true,
    },
    referrer: {
      type: String,
      default: "",
    },
    userAgent: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Index for efficient analytics queries
PageViewSchema.index({ createdAt: -1 });
PageViewSchema.index({ path: 1, createdAt: -1 });

const PageView: Model<IPageView> =
  mongoose.models.PageView ||
  mongoose.model<IPageView>("PageView", PageViewSchema);

export default PageView;
