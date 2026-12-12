import mongoose, { Schema, Document, Model } from "mongoose";
import {
  addLeanPiiDecryption,
  encryptedStringField,
} from "@/lib/pii-encryption";

export interface ITestimonial extends Document {
  name: string;
  initials: string;
  rating: number;
  review: string;
  serviceUsed: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TestimonialSchema: Schema = new Schema<ITestimonial>(
  {
    name: encryptedStringField("Testimonial.name", {
      required: [true, "Name is required"],
      trim: true,
    }),
    initials: encryptedStringField("Testimonial.initials", {
      required: [true, "Initials are required"],
      trim: true,
    }),
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      default: 5,
    },
    review: encryptedStringField("Testimonial.review", {
      required: [true, "Review is required"],
    }),
    serviceUsed: {
      type: String,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

addLeanPiiDecryption(TestimonialSchema, [
  { path: "name" },
  { path: "initials" },
  { path: "review" },
]);

const Testimonial: Model<ITestimonial> = mongoose.models.Testimonial || mongoose.model<ITestimonial>("Testimonial", TestimonialSchema);

export default Testimonial;
