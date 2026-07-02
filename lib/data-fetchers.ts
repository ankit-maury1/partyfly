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
    const [categories, serviceCounts] = await Promise.all([
      Category.find({ isActive: true }).sort({ order: 1 }).lean(),
      Service.aggregate([
        { $match: { isActive: true } },
        { $unwind: "$category" },
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ])
    ]);

    const countMap = serviceCounts.reduce((acc: Record<string, number>, curr: any) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {});

    const mappedCategories = categories.map((cat: any) => ({
      ...cat,
      count: countMap[cat.name] || 0
    }));

    return JSON.parse(JSON.stringify(mappedCategories));
  },
  ['categories'],
  { revalidate: REVALIDATE_TIME, tags: ['categories'] }
);

export const getKidsThemes = unstable_cache(
  async () => {
    await dbConnect();
    const [themes, themeCounts] = await Promise.all([
      KidsTheme.find({ isActive: true }).sort({ order: 1 }).lean(),
      Service.aggregate([
        { $match: { isActive: true } },
        { $unwind: "$theme" },
        { $group: { _id: "$theme", count: { $sum: 1 } } }
      ])
    ]);

    const countMap = themeCounts.reduce((acc: Record<string, number>, curr: any) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {});

    const mappedThemes = themes.map((t: any) => ({
      ...t,
      count: countMap[t.name] || 0
    }));

    return JSON.parse(JSON.stringify(mappedThemes));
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
  async (slugParam: string) => {
    await dbConnect();
    
    // 1. Try extracting shortId
    const parts = slugParam.split("-");
    const possibleShortId = parts.length > 1 ? parts.pop() : null;
    
    let service = null;
    
    if (possibleShortId) {
      service = await Service.findOne({ shortId: possibleShortId, isActive: true }).lean();
    }
    
    // 2. Fallback to exact slug match (for legacy URLs)
    if (!service) {
      service = await Service.findOne({ slug: slugParam, isActive: true }).lean();
    }

    if (!service) return null;
    
    // Determine the expected slug
    const nameSlug = service.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const expectedSlug = service.shortId ? `${nameSlug}-${service.shortId}` : service.slug;

    return { 
      service: JSON.parse(JSON.stringify(service)), 
      expectedSlug 
    };
  },
  ['service-by-slug-hybrid'],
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
