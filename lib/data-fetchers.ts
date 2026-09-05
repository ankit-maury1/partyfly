import { cache } from "react";
import dbConnect from "./mongodb";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import Service from "@/models/Service";
import SiteConfigModel from "@/models/SiteConfig";
import Testimonial from "@/models/Testimonial";
import HeroImage from "@/models/HeroImage";
import { getServiceUrlSlug } from "@/lib/format";
import type { IHeroImage, ICategory, ITheme, IService, ISiteConfig, ITestimonial, GooglePlaceData } from "@/types";

export const getHeroImages = cache(async (): Promise<IHeroImage[]> => {
  await dbConnect();
  const heroImages = await HeroImage.find({ isActive: true })
    .sort({ order: 1 })
    .lean();
  return JSON.parse(JSON.stringify(heroImages));
});

export const getSiteConfig = cache(async (): Promise<ISiteConfig | null> => {
  await dbConnect();
  const config = await SiteConfigModel.findOne().lean();
  if (!config) return null;
  
  const plainConfig = JSON.parse(JSON.stringify(config)) as ISiteConfig;

  // ── Normalize legacy string whatsapp field ─────────────────────────
  // Old DB documents stored contact.whatsapp as a plain phone number string
  // instead of { number, displayNumber, defaultMessage }
  if (plainConfig?.socialLinks?.whatsapp && typeof plainConfig.socialLinks.whatsapp === "string") {
    // Keep as is - whatsapp is already a string in ISiteConfig
  }

  return plainConfig;
});

// Shared aggregation: runs ONCE per request (React cache deduplicates parallel calls)
const getServiceCountMaps = cache(async (): Promise<{
  categoryCountMap: Record<string, number>;
  themeCountMap: Record<string, number>;
}> => {
  await dbConnect();
  const [categoryAgg, themeAgg] = await Promise.all([
    Service.aggregate([
      { $match: { isActive: true } },
      { $unwind: "$category" },
      { $group: { _id: "$category", count: { $sum: 1 } } }
    ]),
    Service.aggregate([
      { $match: { isActive: true } },
      { $unwind: "$theme" },
      { $group: { _id: "$theme", count: { $sum: 1 } } }
    ])
  ]);
  return {
    categoryCountMap: categoryAgg.reduce((acc: Record<string, number>, curr) => { acc[curr._id] = curr.count; return acc; }, {}),
    themeCountMap:    themeAgg.reduce((acc: Record<string, number>, curr) => { acc[curr._id] = curr.count; return acc; }, {}),
  };
});

export const getCategories = cache(async (): Promise<(ICategory & { count: number })[]> => {
  await dbConnect();
  const [categories, { categoryCountMap }] = await Promise.all([
    Category.find({ isActive: true }).sort({ order: 1 }).lean(),
    getServiceCountMaps(),
  ]);

  const mappedCategories = (categories as unknown as ICategory[]).map((cat) => ({
    ...cat,
    count: categoryCountMap[cat.shortId || cat.slug] || 0
  }));

  return JSON.parse(JSON.stringify(mappedCategories));
});

export const getKidsThemes = cache(async (): Promise<(ITheme & { count: number })[]> => {
  await dbConnect();
  const [themes, { themeCountMap }] = await Promise.all([
    KidsTheme.find({ isActive: true }).sort({ order: 1 }).lean(),
    getServiceCountMaps(),
  ]);

  const mappedThemes = (themes as unknown as ITheme[]).map((t) => ({
    ...t,
    count: themeCountMap[t.shortId || t.slug] || 0
  }));

  return JSON.parse(JSON.stringify(mappedThemes));
});

// Fetches only the fields needed by the hero carousel + service cards
// (avoids loading heavy fields like description/gallery on the home page)
export const getServices = cache(async (): Promise<IService[]> => {
  await dbConnect();
  const services = await Service.find({ isActive: true })
    .select("title slug shortId imageUrl isActive isFeatured order category theme priceActual priceDiscounted location description features")
    .sort({ order: 1 })
    .lean();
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

export const getTestimonials = cache(async (): Promise<ITestimonial[]> => {
  await dbConnect();
  const testimonials = await Testimonial.find({ isActive: true }).sort({ order: 1 }).lean();
  return JSON.parse(JSON.stringify(testimonials));
});

export const getGoogleReviews = cache(async (): Promise<GooglePlaceData | null> => {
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
