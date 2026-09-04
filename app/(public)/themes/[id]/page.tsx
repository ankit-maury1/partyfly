import type { Metadata } from "next";
import { getKidsThemes } from "@/lib/data-fetchers";
import { formatDisplaySlug } from "@/lib/format";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://partyfly.in";

export async function generateStaticParams() {
  try {
    const themes = await getKidsThemes();
    return themes.map((t: any) => ({
      id: t.slug || t.shortId || t._id?.toString() || "theme",
    }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const themeName = formatDisplaySlug(id) || "Kids Party Theme";
  const title = `${themeName} Decoration in Kolkata | Partyfly`;
  const description = `Book premium ${themeName} party decoration setup in Kolkata. Custom themes, on-time setup & best packages by Partyfly.`;
  const canonicalUrl = `${BASE_URL}/themes/${id}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Partyfly Kolkata",
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ThemeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const formattedTitle = formatDisplaySlug(id) || id;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${formattedTitle} Party Decoration in Kolkata`,
    description: `Book ${formattedTitle} party decoration setup in Kolkata with Partyfly.`,
    brand: {
      "@type": "Brand",
      name: "Partyfly",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: `${BASE_URL}/themes/${id}`,
    },
  };

  return (
    <div className="min-h-screen bg-[var(--pf-bg)] px-5 py-24 sm:px-8 lg:px-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-7xl text-center">
        <h1 className="mb-6 text-4xl font-extrabold sm:text-5xl text-[var(--pf-text)]">
          {formattedTitle} Decoration in Kolkata
        </h1>
        <p className="text-pf-text-secondary max-w-xl mx-auto">
          Explore our exclusive {formattedTitle} party themes for birthdays and special events in Kolkata. Contact us on WhatsApp for custom designs & pricing.
        </p>
      </div>
    </div>
  );
}
