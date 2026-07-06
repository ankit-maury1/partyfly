import type { MetadataRoute } from "next";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";

const BASE_URL = "https://partyfly.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // ── Static pages ──────────────────────────────────────
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/services`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/themes`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];

  // ── Dynamic service pages ─────────────────────────────
  try {
    await dbConnect();
    const services = await Service.find({ isActive: true })
      .select("shortId slug updatedAt imageUrl")
      .lean();

    const servicePages: MetadataRoute.Sitemap = services.map((service: any) => {
      const serviceSlug = service.shortId || service.slug;
      return {
        url: `${BASE_URL}/services/${serviceSlug}`,
        lastModified: service.updatedAt || new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.8,
        images: service.imageUrl ? [service.imageUrl] : undefined,
      };
    });

    return [...staticPages, ...servicePages];
  } catch (error) {
    console.error("Error generating sitemap:", error);
    return staticPages;
  }
}
