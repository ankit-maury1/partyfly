import { unstable_cache } from "next/cache";
import dbConnect from "./mongodb";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import Service from "@/models/Service";
import SiteConfigModel from "@/models/SiteConfig";
import Testimonial from "@/models/Testimonial";
import HeroImage from "@/models/HeroImage";
import { getServiceUrlSlug } from "@/lib/format";
import type { IHeroImage, ICategory, ITheme, IService, ISiteConfig, ITestimonial, GooglePlaceData } from "@/types";

export const getHeroImages = unstable_cache(
  async (): Promise<IHeroImage[]> => {
    try {
      await dbConnect();
      const heroImages = await HeroImage.find({ isActive: true })
        .sort({ order: 1 })
        .lean();
      return JSON.parse(JSON.stringify(heroImages));
    } catch (error) {
      console.error("Error fetching hero images:", error);
      return [];
    }
  },
  ['heroImages'],
  { revalidate: 3600, tags: ['heroImages'] }
);

export const getSiteConfig = unstable_cache(
  async (): Promise<ISiteConfig | null> => {
    try {
      await dbConnect();
      const config = await SiteConfigModel.findOne().lean();
      if (!config) return null;
      
      const plainConfig = JSON.parse(JSON.stringify(config)) as ISiteConfig;

      if (plainConfig?.socialLinks?.whatsapp && typeof plainConfig.socialLinks.whatsapp === "string") {
        // Keep as is
      }

      return plainConfig;
    } catch (error) {
      console.error("Error fetching site config:", error);
      throw error;
    }
  },
  ['siteConfig'],
  { revalidate: 3600, tags: ['siteConfig'] }
);

// Shared aggregation: runs once and cached across requests
const getServiceCountMaps = unstable_cache(
  async (): Promise<{
    categoryCountMap: Record<string, number>;
    themeCountMap: Record<string, number>;
  }> => {
    try {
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
        categoryCountMap: categoryAgg.reduce((acc: Record<string, number>, curr: any) => { acc[curr._id] = curr.count; return acc; }, {}),
        themeCountMap:    themeAgg.reduce((acc: Record<string, number>, curr: any) => { acc[curr._id] = curr.count; return acc; }, {}),
      };
    } catch (error) {
      console.error("Error fetching service counts:", error);
      return { categoryCountMap: {}, themeCountMap: {} };
    }
  },
  ['serviceCountMaps'],
  { revalidate: 3600, tags: ['services', 'categories', 'themes'] }
);

export const getCategories = unstable_cache(
  async (): Promise<(ICategory & { count: number })[]> => {
    try {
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
    } catch (error) {
      console.error("Error fetching categories:", error);
      return [];
    }
  },
  ['categories'],
  { revalidate: 3600, tags: ['categories'] }
);

export const getKidsThemes = unstable_cache(
  async (): Promise<(ITheme & { count: number })[]> => {
    try {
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
    } catch (error) {
      console.error("Error fetching kids themes:", error);
      return [];
    }
  },
  ['kidsThemes'],
  { revalidate: 3600, tags: ['themes'] }
);

export const getServices = unstable_cache(
  async (): Promise<IService[]> => {
    try {
      await dbConnect();
      const services = await Service.find({ isActive: true })
        .select("title slug shortId imageUrl isActive isFeatured order category theme priceActual priceDiscounted location description features")
        .sort({ order: 1 })
        .lean();
      return JSON.parse(JSON.stringify(services));
    } catch (error) {
      console.error("Error fetching services:", error);
      return [];
    }
  },
  ['services_list'],
  { revalidate: 3600, tags: ['services'] }
);

export const getServiceBySlug = async (slugParam: string) => {
  // We don't cache this wrapper completely because slugParam changes, 
  // but we can cache the internal DB call if we want. For now, since Next.js fetches 
  // are often cached at the segment level, this is okay. 
  // Let's explicitly cache the inner query to save DB compute.
  const fetchService = unstable_cache(
    async (slug: string) => {
      try {
        await dbConnect();
        
        let service = await Service.findOne({ shortId: slug, isActive: true }).lean();
        
        if (!service) {
          service = await Service.findOne({ slug: slug, isActive: true }).lean();
        }
        
        if (!service) {
          const parts = slug.split("-");
          const possibleShortId = parts.length > 1 ? parts.pop() : null;
          if (possibleShortId) {
            service = await Service.findOne({ shortId: possibleShortId, isActive: true }).lean();
          }
        }
      
        if (!service) return null;
        
        const plainService = JSON.parse(JSON.stringify(service));
        const expectedSlug = getServiceUrlSlug(plainService);
      
        return { 
          service: plainService, 
          expectedSlug 
        };
      } catch (error) {
        console.error("Error fetching service by slug:", error);
        return null;
      }
    },
    [`service_slug_${slugParam}`],
    { revalidate: 3600, tags: ['services'] }
  );

  return fetchService(slugParam);
};

export const getTestimonials = unstable_cache(
  async (): Promise<ITestimonial[]> => {
    try {
      await dbConnect();
      const testimonials = await Testimonial.find({ isActive: true }).sort({ order: 1 }).lean();
      return JSON.parse(JSON.stringify(testimonials));
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      return [];
    }
  },
  ['testimonials'],
  { revalidate: 3600, tags: ['testimonials'] }
);

export const getGoogleReviews = unstable_cache(
  async (): Promise<GooglePlaceData | null> => {
    const apiKey = process.env.GOOGLE_PLACE_API_KEY;
    const placeId = process.env.GOOGLE_PLACE_ID;

    if (!apiKey || !placeId) {
      return null;
    }

    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,rating,user_ratings_total,reviews&key=${apiKey}`,
        { next: { revalidate: 3600 } }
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
  },
  ['googleReviews'],
  { revalidate: 3600, tags: ['googleReviews'] }
);
