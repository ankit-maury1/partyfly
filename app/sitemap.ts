import type { MetadataRoute } from "next";
import { getServices, getKidsThemes } from "@/lib/data-fetchers";
import { getServiceUrlSlug } from "@/lib/format";
import { getPublicKidsThemeSlug } from "@/lib/public-kids-theme-name";
import { resolveSecureBaseUrl } from "@/lib/secure-url";
import type { IService, ITheme } from "@/types";

const BASE_URL = resolveSecureBaseUrl(
  process.env.NEXT_PUBLIC_SITE_URL,
  "NEXT_PUBLIC_SITE_URL"
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, themes] = await Promise.all([
    getServices().catch(() => []),
    getKidsThemes().catch(() => []),
  ]);

  const lastMod = new Date();

  // Static routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}`,
      lastModified: lastMod,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/services`,
      lastModified: lastMod,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: lastMod,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/themes`,
      lastModified: lastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: lastMod,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/faq`,
      lastModified: lastMod,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/gallery`,
      lastModified: lastMod,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: lastMod,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: lastMod,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/cancellation`,
      lastModified: lastMod,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/delivery-policy`,
      lastModified: lastMod,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/book`,
      lastModified: lastMod,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  // Dynamic Service routes
  const serviceRoutes: MetadataRoute.Sitemap = services.map((service: IService) => {
    const slug = getServiceUrlSlug(service);
    return {
      url: `${BASE_URL}/services/${slug}`,
      lastModified: service.updatedAt ? new Date(service.updatedAt) : lastMod,
      changeFrequency: "weekly",
      priority: service.isFeatured ? 0.9 : 0.8,
    };
  });

  // Dynamic Theme routes
  const themeRoutes: MetadataRoute.Sitemap = themes.map((theme: ITheme) => {
    const themeId = getPublicKidsThemeSlug(
      theme.name,
      theme.slug || theme.shortId || theme._id?.toString()
    );
    return {
      url: `${BASE_URL}/themes/${themeId}`,
      lastModified: lastMod,
      changeFrequency: "weekly",
      priority: 0.7,
    };
  });

  return [...staticRoutes, ...serviceRoutes, ...themeRoutes];
}
