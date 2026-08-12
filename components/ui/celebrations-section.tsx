"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { CELEBRATION_CATEGORIES, CelebrationCategory } from "@/config/celebration-categories";
import SectionHeading from "@/components/ui/section-heading";

// Reusable SVG fallback icon (clean professional party icon, no emojis)
function CelebrationIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z"
      />
    </svg>
  );
}

export default function CelebrationsSection({
  heading = "What Are You Celebrating?",
  subtitle = "Explore our top curated decoration themes and event setups"
}: {
  heading?: string;
  subtitle?: string;
}) {
  const [categories, setCategories] = useState<CelebrationCategory[]>(CELEBRATION_CATEGORIES);

  // Hybrid architecture: Static data loaded instantly, with background dynamic fetch for new items
  useEffect(() => {
    async function syncDynamicCategories() {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const dynamicCats = Array.isArray(data) ? data : data?.categories;
        if (Array.isArray(dynamicCats) && dynamicCats.length > 0) {
          // Merge dynamic DB items into static list if not already present
          setCategories((prev) => {
            const existingSlugs = new Set(prev.map((c) => c.slug));
            const newItems: CelebrationCategory[] = [];

            for (const dCat of dynamicCats) {
              const slug = dCat.slug || dCat.name?.toLowerCase().replace(/\s+/g, "-");
              if (slug && !existingSlugs.has(slug)) {
                newItems.push({
                  id: dCat._id || slug,
                  slug: slug,
                  title: dCat.name || slug,
                  href: `/services?category=${slug}`,
                  imageUrl: dCat.imageUrl,
                  imageAlt: dCat.name || "Celebration Category",
                  description: dCat.description,
                  isFeatured: false
                });
              }
            }

            return newItems.length > 0 ? [...prev, ...newItems] : prev;
          });
        }
      } catch {
        // Silently preserve static categories on network fail
      }
    }

    syncDynamicCategories();
  }, []);

  // SEO JSON-LD Structured Data Schema
  const schemaData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": heading,
    "numberOfItems": categories.length,
    "itemListElement": categories.map((cat, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "name": cat.title,
      "url": `https://partyfly.in${cat.href}`,
      "image": cat.imageUrl ? `https://partyfly.in${cat.imageUrl}` : undefined
    }))
  };

  return (
    <section
      id="celebrations"
      className="px-3 pt-6 pb-4 sm:px-8 sm:py-10 lg:px-12"
      aria-labelledby="celebrations-heading"
    >
      {/* Inject JSON-LD Schema for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
      />

      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="mb-6 text-center sm:text-left">
          <h2
            id="celebrations-heading"
            className="text-2xl font-extrabold text-(--pf-text) sm:text-3xl lg:text-4xl"
          >
            {heading}
          </h2>
          {subtitle && (
            <p className="mt-1 text-xs text-(--pf-text-secondary) sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>

        {/* 
          MOBILE VIEW (< sm):
          Smooth 2-row horizontal scroll/swipe container flowing right.
        */}
        <div className="block sm:hidden">
          <div
            className="no-scrollbar -mx-3 flex overflow-x-auto px-3 py-2 scroll-smooth"
            style={{
              display: "grid",
              gridTemplateRows: "repeat(2, auto)",
              gridAutoFlow: "column",
              gridAutoColumns: "135px",
              gap: "12px"
            }}
          >
            {categories.map((cat) => (
              <article key={cat.id} className="h-full">
                <Link
                  href={cat.href}
                  className="glass-card group flex flex-col items-center justify-start rounded-2xl border border-(--pf-border) bg-(--pf-surface) p-2.5 text-center transition-all duration-300 hover:border-pf-accent hover:bg-(--pf-surface-hover) active:scale-95 h-full"
                >
                  {/* Maximized Image Area */}
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-(--pf-bg-alt) shadow-xs transition-transform duration-300 group-hover:scale-105">
                    {cat.imageUrl ? (
                      <Image
                        src={cat.imageUrl}
                        alt={cat.imageAlt || cat.title}
                        fill
                        sizes="96px"
                        className="object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-(--pf-text-secondary)">
                        <CelebrationIcon className="h-8 w-8" />
                      </div>
                    )}
                  </div>

                  {/* Clean Title with Tight Whitespace */}
                  <div className="mt-2 flex w-full grow items-center justify-center px-0.5">
                    <h3 className="text-xs font-bold leading-snug text-(--pf-text) line-clamp-2">
                      {cat.title}
                    </h3>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>

        {/* 
          DESKTOP VIEW (sm+):
          Clean, spacious responsive grid (4 cols on sm, 5 cols on md, 6 cols on lg)
        */}
        <div className="hidden sm:grid sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6 lg:gap-5">
          {categories.map((cat) => (
            <article key={cat.id}>
              <Link
                href={cat.href}
                className="glass-card group flex flex-col items-center justify-start rounded-2xl border border-(--pf-border) bg-(--pf-surface) p-3 text-center transition-all duration-300 hover:-translate-y-1 hover:border-pf-accent hover:bg-(--pf-surface-hover) hover:shadow-lg active:scale-95 h-full"
              >
                {/* Maximized Image Area covering the card width */}
                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-(--pf-bg-alt) shadow-sm transition-transform duration-300 group-hover:scale-105 md:h-32 md:w-32">
                  {cat.imageUrl ? (
                    <Image
                      src={cat.imageUrl}
                      alt={cat.imageAlt || cat.title}
                      fill
                      sizes="(max-width: 1024px) 112px, 128px"
                      className="object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-(--pf-text-secondary)">
                      <CelebrationIcon className="h-10 w-10" />
                    </div>
                  )}
                </div>

                {/* Clean Professional Title */}
                <div className="mt-2.5 flex w-full grow items-center justify-center px-1">
                  <h3 className="text-sm font-bold text-(--pf-text) leading-snug transition-colors group-hover:text-pf-accent line-clamp-2">
                    {cat.title}
                  </h3>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
