import { unstable_cache } from "next/cache";
import { cache } from "react";
import dbConnect from "./mongodb";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import Service from "@/models/Service";
import SiteConfigModel from "@/models/SiteConfig";
import Testimonial from "@/models/Testimonial";
import HeroImage from "@/models/HeroImage";
import { getServiceUrlSlug } from "@/lib/format";
import { formatPhoneDisplay, formatWhatsAppNumber } from "@/lib/phone";
import {
  getPublicKidsThemeName,
  getPublicKidsThemeSlug,
} from "@/lib/public-kids-theme-name";
import type { ICategory, ITheme, IService, ISiteConfig, ITestimonial, GooglePlaceData } from "@/types";

export const getHeroImages = cache(
  unstable_cache(
    async (): Promise<{ url: string; title: string }[]> => {
      try {
        await dbConnect();
        // Fetch only url and title; exclude _id to save transfer overhead
        const heroImages = await HeroImage.find({ isActive: true })
          .select("url title -_id")
          .sort({ order: 1 })
          .lean();

        if (heroImages && heroImages.length > 0) {
          return heroImages.map((h: any) => ({ url: h.url, title: h.title }));
        }

        return [];
      } catch (error) {
        console.error("Error fetching hero images:", error);
        return [];
      }
    },
    ['heroImages'],
    { revalidate: 3600, tags: ['heroImages', 'services'] }
  )
);

export const getHomepageData = cache(async () => {
  const [siteConfig, categories, kidsThemes, heroImages, services] = await Promise.all([
    getSiteConfig(),
    getCategories(),
    getKidsThemes(),
    getHeroImages(),
    getServices(),
  ]);

  return {
    siteConfig,
    categories,
    kidsThemes,
    heroImages: heroImages.length > 0
      ? heroImages
      : services.slice(0, 5).map((service) => ({ url: service.imageUrl, title: service.title })),
    services,
    featuredServices: services.filter((service) => service.isFeatured),
  };
});

export const getSiteConfig = cache(
  unstable_cache(
    async (): Promise<ISiteConfig | null> => {
      try {
        await dbConnect();
        // Only fetch sections displayed on the public site, excluding unreferenced
        // howItWorks, stats, testimonialsSection, featuredSection, and internal mongo fields
        const config = await SiteConfigModel.findOne()
          .select("brand contact legal social seo hero categoriesSection ctaBanner policies -_id")
          .lean();
        if (!config) return null;
        
        if (config?.contact) {
          const waRaw =
            typeof (config.contact as any).whatsapp === "object"
              ? (config.contact as any).whatsapp?.number || (config.contact as any).whatsapp?.displayNumber
              : (config.contact as any).whatsapp;
          (config.contact as any).whatsapp = {
            number: formatWhatsAppNumber(waRaw, ""),
            displayNumber: formatPhoneDisplay(waRaw, ""),
            defaultMessage:
              (typeof (config.contact as any).whatsapp === "object"
                ? (config.contact as any).whatsapp?.defaultMessage
                : "") || "Hi! I want to book a decoration.",
          };
          (config.contact as any).phone = formatPhoneDisplay(config.contact.phone || waRaw, "");
        }
        
        return config as unknown as ISiteConfig;
      } catch (error) {
        console.error("Error fetching site config:", error);
        throw error;
      }
    },
    ['siteConfig'],
    { revalidate: 3600, tags: ['siteConfig'] }
  )
);

// Cached aggregation for category counts (themes count is not displayed anywhere)
const getCategoryCountMap = cache(
  unstable_cache(
    async (): Promise<Record<string, number>> => {
      try {
        await dbConnect();
        const categoryAgg = await Service.aggregate([
          { $match: { isActive: true } },
          { $unwind: "$category" },
          { $group: { _id: "$category", count: { $sum: 1 } } }
        ]);
        return categoryAgg.reduce((acc: Record<string, number>, curr: any) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {});
      } catch (error) {
        console.error("Error fetching category service counts:", error);
        return {};
      }
    },
    ['categoryCountMap'],
    { revalidate: 3600, tags: ['services', 'categories'] }
  )
);

export const getCategories = cache(
  unstable_cache(
    async (): Promise<(ICategory & { count: number; imageUrl?: string; description?: string; icon?: string })[]> => {
      try {
        await dbConnect();
        const [categories, categoryCountMap] = await Promise.all([
          Category.find({ isActive: true })
            .select("name slug imageUrl description shortId icon order count")
            .sort({ order: 1 })
            .lean(),
          getCategoryCountMap(),
        ]);

        return categories.map((cat: any) => ({
          _id: cat._id.toString(),
          name: cat.name,
          slug: cat.slug,
          shortId: cat.shortId || "",
          imageUrl: cat.imageUrl || "",
          description: cat.description || "",
          icon: cat.icon || "",
          count: categoryCountMap[cat.shortId || cat.slug] || cat.count || 0,
          order: cat.order || 0,
          isActive: true,
        }));
      } catch (error) {
        console.error("Error fetching categories:", error);
        return [];
      }
    },
    ['categories'],
    { revalidate: 3600, tags: ['categories'] }
  )
);

export const getKidsThemes = cache(
  unstable_cache(
    async (): Promise<(ITheme & { count: number })[]> => {
      try {
        await dbConnect();
        // Fetch only relevant fields for kids themes grid. No heavy service aggregation needed.
        const themes = await KidsTheme.find({ isActive: true })
          .select("name slug imageUrl altText gender shortId order")
          .sort({ order: 1 })
          .lean();

        return themes.map((t: any) => ({
          _id: t._id.toString(),
          name: getPublicKidsThemeName(t.name, t.slug),
          slug: getPublicKidsThemeSlug(t.name, t.slug),
          imageUrl: t.imageUrl || "",
          altText: getPublicKidsThemeName(t.altText || t.name, t.slug),
          gender: t.gender || "both",
          shortId: t.shortId || "",
          order: t.order || 0,
          count: 0,
          isActive: true,
        }));
      } catch (error) {
        console.error("Error fetching kids themes:", error);
        return [];
      }
    },
    ['kidsThemes'],
    { revalidate: 3600, tags: ['themes'] }
  )
);

export const getServicesCatalog = cache(
  unstable_cache(
    async (): Promise<IService[]> => {
      try {
        await dbConnect();
        // Minimal projection for /services listing cards and client filtering
        const services = await Service.find({ isActive: true })
          .select("title slug shortId imageUrl isFeatured category theme priceActual priceDiscounted")
          .sort({ order: 1 })
          .lean();

        return services.map((s: any) => ({
          _id: s._id.toString(),
          title: s.title,
          slug: s.slug,
          shortId: s.shortId || "",
          imageUrl: s.imageUrl || "",
          isFeatured: !!s.isFeatured,
          category: s.category || [],
          theme: s.theme || [],
          priceActual: s.priceActual,
          priceDiscounted: s.priceDiscounted,
          description: "",
          features: [],
          isActive: true,
        })) as unknown as IService[];
      } catch (error) {
        console.error("Error fetching services catalog:", error);
        return [];
      }
    },
    ['services_catalog_slim'],
    { revalidate: 3600, tags: ['services'] }
  )
);

export const getCategoriesSlim = cache(
  unstable_cache(
    async (): Promise<Pick<ICategory, "name" | "slug" | "shortId">[]> => {
      try {
        await dbConnect();
        // Minimal projection without extra Service.aggregate count query
        const categories = await Category.find({ isActive: true })
          .select("name slug shortId -_id")
          .sort({ order: 1 })
          .lean();

        return categories.map((cat: any) => ({
          name: cat.name,
          slug: cat.slug,
          shortId: cat.shortId || "",
        }));
      } catch (error) {
        console.error("Error fetching slim categories:", error);
        return [];
      }
    },
    ['categories_slim'],
    { revalidate: 3600, tags: ['categories'] }
  )
);

export const getKidsThemesSlim = cache(
  unstable_cache(
    async (): Promise<Pick<ITheme, "name" | "slug" | "shortId">[]> => {
      try {
        await dbConnect();
        const themes = await KidsTheme.find({ isActive: true })
          .select("name slug shortId -_id")
          .sort({ order: 1 })
          .lean();

        return themes.map((t: any) => ({
          name: getPublicKidsThemeName(t.name, t.slug),
          slug: getPublicKidsThemeSlug(t.name, t.slug),
          shortId: t.shortId || "",
        }));
      } catch (error) {
        console.error("Error fetching slim kids themes:", error);
        return [];
      }
    },
    ['kids_themes_slim'],
    { revalidate: 3600, tags: ['themes'] }
  )
);

export const getServices = unstable_cache(
  async (): Promise<IService[]> => {
    try {
      await dbConnect();
      // Drop heavy features text array, image delete keys, and audit fields not needed in service listings/cards
      const services = await Service.find({ isActive: true })
        .select("title slug shortId imageUrl isFeatured order category theme priceActual priceDiscounted location description updatedAt")
        .sort({ order: 1 })
        .lean();

      return services.map((s: any) => ({
        _id: s._id.toString(),
        title: s.title,
        slug: s.slug,
        shortId: s.shortId || "",
        imageUrl: s.imageUrl || "",
        isFeatured: !!s.isFeatured,
        order: s.order || 0,
        category: s.category || [],
        theme: s.theme || [],
        priceActual: s.priceActual,
        priceDiscounted: s.priceDiscounted,
        location: s.location || "Kolkata",
        description: s.description || "",
        isActive: true,
        features: [],
        updatedAt: s.updatedAt,
      })) as unknown as IService[];
    } catch (error) {
      console.error("Error fetching services:", error);
      return [];
    }
  },
  ['services_list'],
  { revalidate: 3600, tags: ['services'] }
);

export const getServiceSlugs = unstable_cache(
  async (): Promise<{ slug: string; shortId?: string }[]> => {
    try {
      await dbConnect();
      return await Service.find({ isActive: true })
        .select("slug shortId -_id")
        .lean();
    } catch (error) {
      console.error("Error fetching service slugs:", error);
      return [];
    }
  },
  ['service_slugs'],
  { revalidate: 3600, tags: ['services'] }
);

export const getRelatedServices = async (currentId: string, category?: string | string[]): Promise<Partial<IService>[]> => {
  try {
    await dbConnect();
    const catArray = Array.isArray(category) ? category : category ? [category] : [];
    const query: any = { isActive: true, _id: { $ne: currentId } };
    if (catArray.length > 0) {
      query.category = { $in: catArray };
    }

    let related = await Service.find(query)
      .select("title slug shortId imageUrl priceActual priceDiscounted location description isFeatured category")
      .limit(3)
      .lean();

    if (related.length < 3) {
      const excludedIds = [currentId, ...related.map((r: any) => r._id)];
      const additional = await Service.find({
        isActive: true,
        _id: { $nin: excludedIds }
      })
        .select("title slug shortId imageUrl priceActual priceDiscounted location description isFeatured category")
        .limit(3 - related.length)
        .lean();
      related = [...related, ...additional];
    }

    return related.map((s: any) => ({
      _id: s._id.toString(),
      title: s.title,
      slug: s.slug,
      shortId: s.shortId || "",
      imageUrl: s.imageUrl || "",
      priceActual: s.priceActual,
      priceDiscounted: s.priceDiscounted,
      location: s.location || "Kolkata",
      description: s.description || "",
      isFeatured: !!s.isFeatured,
      category: s.category || [],
      isActive: true,
    }));
  } catch (error) {
    console.error("Error fetching related services:", error);
    return [];
  }
};

export const getServiceBySlug = async (slugParam: string) => {
  const fetchService = unstable_cache(
    async (slug: string) => {
      try {
        await dbConnect();
        
        // Exclude delete keys, audit stamps, admin fields, and pageViews
        const projection = "title slug shortId description category priceActual priceDiscounted location duration imageUrl images.url features isActive isFeatured";
        
        let service = await Service.findOne({ shortId: slug, isActive: true })
          .select(projection)
          .lean();
        
        if (!service) {
          service = await Service.findOne({ slug: slug, isActive: true })
            .select(projection)
            .lean();
        }
        
        if (!service) {
          const parts = slug.split("-");
          const possibleShortId = parts.length > 1 ? parts.pop() : null;
          if (possibleShortId) {
            service = await Service.findOne({ shortId: possibleShortId, isActive: true })
              .select(projection)
              .lean();
          }
        }
      
        if (!service) return null;
        
        const plainService = {
          _id: (service as any)._id.toString(),
          title: (service as any).title,
          slug: (service as any).slug,
          shortId: (service as any).shortId || "",
          description: (service as any).description || "",
          category: (service as any).category || [],
          priceActual: (service as any).priceActual,
          priceDiscounted: (service as any).priceDiscounted,
          location: (service as any).location || "Kolkata",
          duration: (service as any).duration || "",
          imageUrl: (service as any).imageUrl || "",
          images: Array.isArray((service as any).images)
            ? (service as any).images.map((img: any) => ({ url: img.url }))
            : [],
          features: (service as any).features || [],
          isActive: !!(service as any).isActive,
          isFeatured: !!(service as any).isFeatured,
        };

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
      const testimonials = await Testimonial.find({ isActive: true })
        .select("name role content rating avatar order -_id")
        .sort({ order: 1 })
        .lean();
      return testimonials as unknown as ITestimonial[];
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      return [];
    }
  },
  ['testimonials'],
  { revalidate: 3600, tags: ['testimonials'] }
);

export const getGoogleReviews = cache(
  unstable_cache(
  async (): Promise<GooglePlaceData | null> => {
    try {
      const widgetId =
        process.env.ELFSIGHT_WIDGET_ID ||
        "e432427e-562a-45b9-8c47-d21832c367aa";
      const bootUrl = new URL("https://core.service.elfsight.com/p/boot/");
      bootUrl.searchParams.set("w", widgetId);
      bootUrl.searchParams.set(
        "page",
        process.env.ELFSIGHT_PAGE_URL || "https://partyfly.in/"
      );

      const bootResponse = await fetch(bootUrl, {
        next: { revalidate: 3600 },
      });
      if (!bootResponse.ok) {
        console.error(
          "Failed to fetch Elfsight widget bootstrap:",
          bootResponse.statusText
        );
        return null;
      }

      const bootPayload: unknown = await bootResponse.json();
      const widgets =
        bootPayload &&
        typeof bootPayload === "object" &&
        "data" in bootPayload &&
        bootPayload.data &&
        typeof bootPayload.data === "object" &&
        "widgets" in bootPayload.data &&
        bootPayload.data.widgets &&
        typeof bootPayload.data.widgets === "object"
          ? (bootPayload.data.widgets as Record<string, unknown>)
          : null;
      const widget = widgets?.[widgetId];
      const widgetData =
        widget &&
        typeof widget === "object" &&
        "data" in widget &&
        widget.data &&
        typeof widget.data === "object"
          ? widget.data
          : null;
      const widgetToken =
        widgetData &&
        "public_widget_token" in widgetData &&
        typeof widgetData.public_widget_token === "string"
          ? widgetData.public_widget_token
          : null;

      if (!widgetToken) {
        console.error("Elfsight widget bootstrap did not include a public token");
        return null;
      }

      const reviewsUrl =
        "https://service-reviews-ultimate.elfsight.com/data/reviews" +
        "?uris%5B%5D=ChIJmYF-Li13AjoR0oX0tk7u5vc" +
        "&page_length=100" +
        "&exclude_keywords%5B%5D=bad&exclude_keywords%5B%5D=not" +
        "&exclude_keywords%5B%5D=worst&exclude_keywords%5B%5D=poor&order=date";
      const res = await fetch(
        process.env.ELFSIGHT_REVIEWS_API_URL || reviewsUrl,
        {
          headers: { Authorization: `Bearer ${widgetToken}` },
          next: { revalidate: 3600 },
        }
      );

      if (!res.ok) {
        console.error("Failed to fetch Elfsight Reviews:", res.statusText);
        return null;
      }

      const payload: unknown = await res.json();
      if (
        !payload ||
        typeof payload !== "object" ||
        !("status" in payload) ||
        payload.status !== "success" ||
        !("result" in payload) ||
        !payload.result ||
        typeof payload.result !== "object" ||
        !("data" in payload.result) ||
        !Array.isArray(payload.result.data)
      ) {
        console.error("Elfsight Reviews API returned an invalid response");
        return null;
      }

      const reviews = payload.result.data
        .filter(
          (review): review is Record<string, unknown> =>
            !!review && typeof review === "object"
        )
        .map((review) => ({
          id: typeof review.id === "string" ? review.id : undefined,
          author_name:
            typeof review.reviewer_name === "string"
              ? review.reviewer_name
              : "Google user",
          profile_photo_url:
            typeof review.reviewer_picture_url === "string"
              ? review.reviewer_picture_url
              : undefined,
          rating: typeof review.rating === "number" ? review.rating : 0,
          text: typeof review.text === "string" ? review.text : undefined,
          relative_time_description: undefined,
        }))
        .filter((review) => review.rating > 0);

      return {
        rating: reviews.length
          ? reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviews.length
          : undefined,
        user_ratings_total: reviews.length,
        reviews,
      };
    } catch (error) {
      console.error("Error fetching Google Reviews:", error);
      return null;
    }
  },
  ['elfsightReviews'],
  { revalidate: 3600, tags: ['elfsightReviews'] }
  )
);
