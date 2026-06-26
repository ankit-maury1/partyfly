import mongoose, { Schema, Document, Model } from "mongoose";

// 1. Interface banaya taaki TypeScript ko har ek field ka type pata ho
export interface IService extends Document {
    title: string;
    slug: string;
    description: string;
    category: string;
    priceActual: number;
    priceDiscounted: number;
    location: string;
    duration: string;
    imageUrl: string;
    features: string[];
    isActive: boolean;
    isFeatured: boolean;
    theme: string;
    pageViews: number;
    createdBy: string;
    updatedBy: string | null;
    createdAt: Date;
    updatedAt: Date;
}

// 2. Mongoose Schema me IService interface ko pass kiya
const ServiceSchema: Schema = new Schema<IService>(
    {
        title: {
            type: String,
            required: [true, "Title is required"],
            trim: true
        },
        slug: {
            type: String,
            required: [true, "Slug is required"],
            unique: true,
            index: true,
            trim: true
        },
        description: {
            type: String,
            required: [true, "Description is required"]
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true
        },
        priceActual: {
            type: Number,
            required: [true, "Actual price is required"]
        },
        priceDiscounted: {
            type: Number,
            required: [true, "Discounted price is required"]
        },
        location: {
            type: String,
            required: [false, "Location is required"],
            default: "Kolkata"
        },
        duration: {
            type: String,
            required: [true, "Setup duration is required"]
        },
        imageUrl: {
            type: String,
            required: [true, "Image URL from Cloudinary is required"]
        },
        features: {
            type: [String],
            default: []
        },
        isActive: {
            type: Boolean,
            default: true
        },
        isFeatured: {
            type: Boolean,
            default: false
        },
        createdBy: {
            type: String,
            required: [true, "Creator admin name/ID is required"]
        },
        updatedBy: {
            type: String,
            default: null
        },
        theme: {
            type: String,
            default: "",
            index: true
        },
        pageViews: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

// 3. Model ko strongly typed banaya Model<IService> ki madad se
const Service: Model<IService> = mongoose.models.Service || mongoose.model<IService>("Service", ServiceSchema);

export default Service;