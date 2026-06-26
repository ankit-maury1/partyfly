import { unstable_cache } from "next/cache";
import dbConnect from "./mongodb";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import Service from "@/models/Service";
import SiteConfigModel from "@/models/SiteConfig";
import Testimonial from "@/models/Testimonial";

// Cache for 60 seconds (Time-based stale-while-revalidate)
// It serves from cache immediately, and in the background fetches new data if cache is older than 60s.
const REVALIDATE_TIME = 60;

export const getSiteConfig = unstable_cache(
  async () => {
    await dbConnect();
    const config = await SiteConfigModel.findOne().lean();
    if (!config) return null;
    
    // Convert ObjectId to string to avoid serialization issues in Server Components
    const plainConfig = JSON.parse(JSON.stringify(config));
    return plainConfig;
  },
  ['site-config'],
  { revalidate: REVALIDATE_TIME, tags: ['site-config'] }
);

export const getCategories = unstable_cache(
  async () => {
    await dbConnect();
    const categories = await Category.find({ isActive: true }).sort({ order: 1 }).lean();
    return JSON.parse(JSON.stringify(categories));
  },
  ['categories'],
  { revalidate: REVALIDATE_TIME, tags: ['categories'] }
);

export const getKidsThemes = unstable_cache(
  async () => {
    await dbConnect();
    const themes = await KidsTheme.find({ isActive: true }).sort({ order: 1 }).lean();
    return JSON.parse(JSON.stringify(themes));
  },
  ['kids-themes'],
  { revalidate: REVALIDATE_TIME, tags: ['kids-themes'] }
);

export const getServices = unstable_cache(
  async () => {
    await dbConnect();
    const services = await Service.find({ isActive: true }).sort({ order: 1 }).lean();
    return JSON.parse(JSON.stringify(services));
  },
  ['services'],
  { revalidate: REVALIDATE_TIME, tags: ['services'] }
);

export const getServiceBySlug = unstable_cache(
  async (slug: string) => {
    await dbConnect();
    const service = await Service.findOne({ slug, isActive: true }).lean();
    if (!service) return null;
    return JSON.parse(JSON.stringify(service));
  },
  ['service-by-slug'],
  { revalidate: REVALIDATE_TIME, tags: ['services'] }
);

export const getTestimonials = unstable_cache(
  async () => {
    await dbConnect();
    const testimonials = await Testimonial.find({ isActive: true }).sort({ order: 1 }).lean();
    return JSON.parse(JSON.stringify(testimonials));
  },
  ['testimonials'],
  { revalidate: REVALIDATE_TIME, tags: ['testimonials'] }
);
