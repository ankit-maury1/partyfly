import { cache } from "react";
import dbConnect from "./mongodb";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import Service from "@/models/Service";
import SiteConfigModel from "@/models/SiteConfig";
import Testimonial from "@/models/Testimonial";
import { getServiceUrlSlug } from "@/lib/format";

export const getSiteConfig = cache(async () => {
  await dbConnect();
  const config = await SiteConfigModel.findOne().lean();
  if (!config) return null;
  
  const plainConfig = JSON.parse(JSON.stringify(config));
  return plainConfig;
});

export const getCategories = cache(async () => {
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
    count: countMap[cat.shortId || cat.slug] || 0
  }));

  return JSON.parse(JSON.stringify(mappedCategories));
});

export const getKidsThemes = cache(async () => {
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
    count: countMap[t.shortId || t.slug] || 0
  }));

  return JSON.parse(JSON.stringify(mappedThemes));
});

export const getServices = cache(async () => {
  await dbConnect();
  const services = await Service.find({ isActive: true }).sort({ order: 1 }).lean();
  return JSON.parse(JSON.stringify(services));
});

export const getServiceBySlug = cache(async (slugParam: string) => {
  await dbConnect();
  
  // 1. Try finding by shortId directly
  let service = await Service.findOne({ shortId: slugParam, isActive: true }).lean();
  
  // 2. Fallback to exact slug match (for legacy URLs)
  if (!service) {
    service = await Service.findOne({ slug: slugParam, isActive: true }).lean();
  }
  
  // 3. Fallback for composite slug-shortId
  if (!service) {
    const parts = slugParam.split("-");
    const possibleShortId = parts.length > 1 ? parts.pop() : null;
    if (possibleShortId) {
      service = await Service.findOne({ shortId: possibleShortId, isActive: true }).lean();
    }
  }

  if (!service) return null;
  
  // Determine the expected canonical SEO slug
  const plainService = JSON.parse(JSON.stringify(service));
  const expectedSlug = getServiceUrlSlug(plainService);

  return { 
    service: plainService, 
    expectedSlug 
  };
});

export const getTestimonials = cache(async () => {
  await dbConnect();
  const testimonials = await Testimonial.find({ isActive: true }).sort({ order: 1 }).lean();
  return JSON.parse(JSON.stringify(testimonials));
});

export const getGoogleReviews = cache(async () => {
  const apiKey = process.env.GOOGLE_PLACE_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!apiKey || !placeId) {
    return null;
  }

  try {
    const res = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,rating,user_ratings_total,reviews&key=${apiKey}`,
      { next: { revalidate: 3600 } } // Cache for 1 hour using Next.js official fetch revalidation
    );
    
    if (!res.ok) {
      console.error("Failed to fetch Google Reviews:", res.statusText);
      return null;
    }
    
    const data = await res.json();
    
    if (data.status !== "OK") {
      console.error("Google Places API error:", data.status, data.error_message);
      return null;
    }

    return data.result;
  } catch (error) {
    console.error("Error fetching Google Reviews:", error);
    return null;
  }
});
