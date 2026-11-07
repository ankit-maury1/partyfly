import { getWhatsAppUrlSimple } from "@/config/site-config";

import { getHomepageData } from "@/lib/data-fetchers";
import HeroCarousel from "@/components/ui/hero-carousel";
// import CategoryStoryPills from "@/components/ui/category-story-pills";
// import TrustStrip from "@/components/ui/trust-strip";
// import CuratedExperienceTabs from "@/components/ui/curated-experience-tabs";
import CelebrationsSection from "@/components/ui/celebrations-section";
import KidsThemesSection from "@/components/ui/kids-themes-section";
import SpecializedServicesSection from "@/components/ui/specialized-services-section";
// Client wrapper that owns ssr:false — must live in a Client Component, not here
import ClientReviews from "@/components/ui/client-reviews-loader";
import PullToRefresh from "@/components/ui/pull-to-refresh";


// ISR: page regenerates in the background every 5 min; previous version served instantly
export const revalidate = 300;

// ── WhatsApp SVG Icon (reusable) ──────────────────────
function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

// ═══════════════════════════════════════════════════════
// HOME PAGE
// ═══════════════════════════════════════════════════════
export default async function Home() {
  const { siteConfig, categories, kidsThemes, heroImages } = await getHomepageData();

  if (!siteConfig) return null;

  const { hero, categoriesSection, ctaBanner } = siteConfig;



  const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://partyfly.in";

  const homeSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${BASE_URL}/#website`,
        url: BASE_URL,
        name: "Partyfly Kolkata",
        description: "Kolkata's premier event decoration platform for birthdays, anniversaries, and theme parties.",
        inLanguage: "en-IN",
      },
      {
        "@type": ["LocalBusiness", "EventPlanner"],
        "@id": `${BASE_URL}/#organization`,
        name: "Partyfly",
        url: BASE_URL,
        logo: `${BASE_URL}/favicon.png`,
        image: `${BASE_URL}/favicon.png`,
        description: "Premier event & party decoration service in Kolkata. Instant online booking for balloon decor, kids theme parties, and anniversary setups.",
        priceRange: "₹₹",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Kolkata",
          addressRegion: "West Bengal",
          addressCountry: "IN",
        },
        areaServed: {
          "@type": "City",
          name: "Kolkata",
        },
      },
    ],
  };

  return (
    <PullToRefresh>
      <main className="flex flex-col overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema) }}
      />
      {/* ══════════════════════════════════════════════════
          HERO SECTION (Auto-playing Carousel)
         ══════════════════════════════════════════════════ */}
      <HeroCarousel hero={hero} heroImages={heroImages} config={siteConfig} />

      {/* ══════════════════════════════════════════════════
          CHERISHX-STYLE CATEGORY STORY PILLS
         ══════════════════════════════════════════════════ */}
      {/* <CategoryStoryPills /> */}

      {/* ══════════════════════════════════════════════════
          TRUST & REASSURANCE STRIP (Express setup, 4.9★, verified stylists)
         ══════════════════════════════════════════════════ */}
      {/* <TrustStrip /> */}


      {/* ══════════════════════════════════════════════════
          WHAT ARE YOU CELEBRATING? (Static & Dynamic Hydrated Section)
         ══════════════════════════════════════════════════ */}
      <CelebrationsSection
        heading={categoriesSection?.heading || "What Are You Celebrating?"}
        subtitle={categoriesSection?.subtitle}
        serverCategories={categories}
      />
      {/* {featuredServices.length > 0 && (
        <CuratedExperienceTabs services={featuredServices} />
      )} */}

      {/* ══════════════════════════════════════════════════
          KIDS THEMES GRID (Client Component with Gender Slider)
         ══════════════════════════════════════════════════ */}
      <KidsThemesSection kidsThemes={kidsThemes} />
      {/* ══════════════════════════════════════════════════
          SPECIALIZED CELEBRATION SERVICES
         ══════════════════════════════════════════════════ */}
      <SpecializedServicesSection />
      {/* ══════════════════════════════════════════════════
          GOOGLE REVIEWS (Cached — 1h localStorage + /api/reviews)
         ══════════════════════════════════════════════════ */}
      <section id="reviews" className="px-4 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 text-center animate-fade-in-up">
            <h2 className="text-2xl font-black tracking-tight text-(--pf-text) sm:text-3xl lg:text-4xl">
              What Our Clients Say
            </h2>
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "0.15s" }}>
            <ClientReviews />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          CTA BANNER
         ══════════════════════════════════════════════════ */}
      <section id="cta-banner" className="px-4 py-8 sm:px-8 sm:py-12 lg:px-12 relative z-10">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] relative
                        bg-linear-to-br from-[#FFF5F7] via-[#FFF0E6] to-[#FDE8EF]
                        dark:bg-linear-to-br dark:from-[#180D1D] dark:via-[#23102B] dark:to-[#120716]
                        border border-[rgba(212,175,55,0.22)] dark:border-white/10
                        shadow-[0_16px_40px_rgba(30,16,36,0.06),0_2px_8px_rgba(200,62,107,0.04)]
                        dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
          {/* Subtle ambient luxury glows */}
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-linear-to-br from-(--pf-accent) to-(--pf-gold) opacity-15 dark:opacity-25 blur-3xl animate-glow-pulse pointer-events-none" />
          <div className="absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-linear-to-tr from-(--pf-gold) to-(--pf-accent) opacity-15 dark:opacity-25 blur-3xl animate-glow-pulse pointer-events-none" style={{ animationDelay: '1.5s' }} />

          <div className="relative z-10 px-5 py-9 text-center sm:px-10 sm:py-14 lg:px-20 animate-fade-in-up">
            <h2 className="mb-4 text-2xl font-black text-(--pf-text) dark:text-white sm:mb-5 sm:text-3xl lg:text-4xl xl:text-5xl tracking-tight">
              {ctaBanner?.heading || ctaBanner?.title || "Ready to Host an Unforgettable Event?"}
            </h2>
            <p className="mb-8 mx-auto max-w-2xl text-sm text-(--pf-text-secondary) dark:text-white/80 font-medium sm:mb-10 sm:text-base lg:text-lg leading-relaxed">
              {ctaBanner?.description || "Book your event decoration in Kolkata with Partyfly today."}
            </p>
            <a
              href={getWhatsAppUrlSimple(siteConfig)}
              target="_blank"
              rel="noopener noreferrer"
              id="cta-banner-whatsapp"
              className="pf-btn pf-btn-primary min-h-12 rounded-xl px-6 py-3.5 text-sm sm:px-8 sm:py-4 sm:text-base"
            >
              <WhatsAppIcon />
              {ctaBanner?.ctaLabel || ctaBanner?.buttonLabel || "Contact Us on WhatsApp"}
            </a>
          </div>
        </div>
      </section>
      </main>
    </PullToRefresh>
  );
}
