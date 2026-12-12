import type { Metadata } from "next";
import Link from "next/link";
import { getKidsThemes } from "@/lib/data-fetchers";
import { formatDisplaySlug } from "@/lib/format";
import {
  getPublicKidsThemeName,
  getPublicKidsThemeSlug,
} from "@/lib/public-kids-theme-name";
import { resolveSecureBaseUrl } from "@/lib/secure-url";

const BASE_URL = resolveSecureBaseUrl(
  process.env.NEXT_PUBLIC_SITE_URL,
  "NEXT_PUBLIC_SITE_URL"
);

export async function generateStaticParams() {
  try {
    const themes = await getKidsThemes();
    return themes.map((t: any) => ({
      id: getPublicKidsThemeSlug(
        t.name,
        t.slug || t.shortId || t._id?.toString()
      ),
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
  const themeName = getPublicKidsThemeName(
    formatDisplaySlug(id) || "Kids Party Theme",
    id
  );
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
  const formattedTitle = getPublicKidsThemeName(formatDisplaySlug(id) || id, id);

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
    <main className="relative min-h-screen overflow-hidden bg-[var(--pf-bg)] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
      <div className="pointer-events-none absolute inset-0 opacity-20" style={{ background: "radial-gradient(ellipse at 50% 0%, var(--pf-accent-soft), transparent 60%)" }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="relative mx-auto max-w-3xl text-center">
        <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.3em] text-pf-accent">
          A PartyFly signature theme
        </p>
        <h1 className="mb-6 text-4xl font-black tracking-tight text-[var(--pf-text)] sm:text-5xl lg:text-6xl">
          {formattedTitle} Decoration in Kolkata
        </h1>
        <p className="mx-auto max-w-xl text-base leading-relaxed text-pf-text-secondary sm:text-lg">
          Explore our exclusive {formattedTitle} party themes for birthdays and special events in Kolkata. Contact us on WhatsApp for custom designs & pricing.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/contact" className="pf-btn pf-btn-primary rounded-full px-6 py-3 text-sm">
            Plan this celebration
          </Link>
          <Link href="/themes" className="inline-flex items-center rounded-full border border-pf-border bg-pf-surface px-6 py-3 text-sm font-bold text-pf-text transition-colors hover:border-pf-accent">
            Browse all themes
          </Link>
        </div>
      </div>
    </main>
  );
}
