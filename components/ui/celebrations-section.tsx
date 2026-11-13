import SafeImage from "./safe-image";
import Link from "next/link";
import { CELEBRATION_CATEGORIES, CelebrationCategory } from "@/config/celebration-categories";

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
  subtitle = "Explore our top curated decoration themes and event setups",
  // serverCategories: dynamic DB categories already fetched server-side
  serverCategories = [],
}: {
  heading?: string;
  subtitle?: string;
  serverCategories?: any[];
}) {
  // Merge server-fetched DB categories with static config — no client fetch needed
  const categories: CelebrationCategory[] = (() => {
    const existingSlugs = new Set(CELEBRATION_CATEGORIES.map((c) => c.slug));
    const newItems: CelebrationCategory[] = [];

    for (const dCat of serverCategories) {
      const slug = dCat.slug || dCat.name?.toLowerCase().replace(/\s+/g, "-");
      if (slug && !existingSlugs.has(slug)) {
        newItems.push({
          id: dCat._id || slug,
          slug,
          title: dCat.name || slug,
          href: `/services?category=${slug}`,
          imageUrl: dCat.imageUrl,
          imageAlt: dCat.name || "Celebration Category",
          description: dCat.description,
          isFeatured: false,
        });
      }
    }

    return newItems.length > 0 ? [...CELEBRATION_CATEGORIES, ...newItems] : CELEBRATION_CATEGORIES;
  })();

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
      className="relative px-4 py-12 sm:px-8 sm:py-16 lg:px-12"
      aria-labelledby="celebrations-heading"
    >
      {/* Inject JSON-LD Schema for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
      />

      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.3em] text-pf-accent">
              Curated for your moment
            </p>
          <h2
            id="celebrations-heading"
            className="text-3xl font-black tracking-tight text-(--pf-text) sm:text-4xl lg:text-5xl"
          >
            {heading}
          </h2>
          {subtitle && (
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-(--pf-text-secondary) sm:text-base">
              {subtitle}
            </p>
          )}
          </div>
          <span className="hidden rounded-full border border-pf-border bg-pf-surface px-4 py-2 text-xs font-semibold text-pf-text-secondary sm:inline-flex">
            Explore the collection
          </span>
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
                  className="glass-card group flex h-full flex-col items-center justify-start rounded-[1.25rem] border border-(--pf-border) bg-(--pf-surface) p-2.5 text-center shadow-[var(--pf-card-shadow)] transition-all duration-300 hover:-translate-y-1 hover:border-pf-border-hover hover:bg-(--pf-surface-hover) hover:shadow-[var(--pf-card-shadow-hover)] active:scale-95"
                >
                  {/* Maximized Image Area */}
                  <div                   className="relative h-28 w-full shrink-0 overflow-hidden rounded-[1rem] bg-(--pf-bg-alt) shadow-sm transition-transform duration-500 group-hover:scale-[1.03]">
                    {cat.imageUrl ? (
                      <SafeImage
                        fallbackTitle={cat.title}
                        useBrandCardFallback={true}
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
                  <div className="mt-3 flex w-full grow items-center justify-between gap-2 px-0.5 text-left">
                    <h3 className="text-xs font-bold leading-snug text-(--pf-text) line-clamp-2">
                      {cat.title}
                    </h3>
                    <svg className="h-3.5 w-3.5 shrink-0 text-pf-accent" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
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
                className="glass-card group flex h-full flex-col items-center justify-start rounded-[1.5rem] border border-(--pf-border) bg-(--pf-surface) p-3.5 text-center shadow-[var(--pf-card-shadow)] transition-all duration-300 hover:-translate-y-1 hover:border-pf-border-hover hover:bg-(--pf-surface-hover) hover:shadow-[var(--pf-card-shadow-hover)] active:scale-95"
              >
                {/* Maximized Image Area covering the card width */}
                <div                 className="relative aspect-[1.12] w-full shrink-0 overflow-hidden rounded-[1.15rem] bg-(--pf-bg-alt) shadow-sm transition-transform duration-500 group-hover:scale-[1.03] md:aspect-[1.15]">
                  {cat.imageUrl ? (
                    <SafeImage
                      fallbackTitle={cat.title}
                      useBrandCardFallback={true}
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
                <div className="mt-3 flex w-full grow items-center justify-between gap-2 px-1 text-left">
                  <h3 className="text-sm font-bold leading-snug text-(--pf-text) transition-colors group-hover:text-pf-accent line-clamp-2">
                    {cat.title}
                  </h3>
                  <svg className="h-4 w-4 shrink-0 text-pf-accent transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
