import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getWhatsAppUrl, getWhatsAppUrlSimple } from "@/config/site-config";
import { getSiteConfig, getCategories, getKidsThemes, getServices, getTestimonials, getGoogleReviews } from "@/lib/data-fetchers";
import ServiceCard from "@/components/ui/service-card";
import { ServiceCardSkeleton } from "@/components/ui/skeleton";
import HeroCarousel from "@/components/ui/hero-carousel";
import SectionHeading from "@/components/ui/section-heading";
import KidsThemesSection from "@/components/ui/kids-themes-section";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// ── Featured Services (async server component) ────────
async function FeaturedServices({ services, maxItems }: { services: any[], maxItems: number }) {
  const featured = services
    .filter((s: any) => s.isActive && s.isFeatured)
    .slice(0, maxItems);

  return (
    <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
      {featured.map((service) => (
        <div key={service._id}>
          <ServiceCard service={service} />
        </div>
      ))}
    </div>
  );
}



// ── Star Icon (reusable) ──────────────────────────────
function StarIcon() {
  return (
    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

// ── WhatsApp SVG Icon (reusable) ──────────────────────
function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

// ── Arrow Icon (reusable) ─────────────────────────────
function ArrowRightIcon() {
  return (
    <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
    </svg>
  );
}

// ═══════════════════════════════════════════════════════
// HOME PAGE
// ═══════════════════════════════════════════════════════
export default async function Home() {
  const [
    siteConfig,
    categories,
    kidsThemes,
    services,
    testimonials,
    googlePlaceData
  ] = await Promise.all([
    getSiteConfig(),
    getCategories(),
    getKidsThemes(),
    getServices(),
    getTestimonials(),
    getGoogleReviews()
  ]);

  if (!siteConfig) return null; // or loading state

  const { hero, categoriesSection, featuredSection, howItWorks, stats, testimonialsSection, ctaBanner } = siteConfig;
  const heroImages = services.slice(0, 5).map((s: any) => ({ url: s.imageUrl, title: s.title }));

  // Merge Google Reviews with existing Testimonials
  let displayTestimonials = [...testimonials];
  let googleRating = null;
  let googleTotalReviews = null;

  if (googlePlaceData && googlePlaceData.reviews) {
    googleRating = googlePlaceData.rating;
    googleTotalReviews = googlePlaceData.user_ratings_total;
    const mappedGoogleReviews = googlePlaceData.reviews.map((gr: any, idx: number) => ({
      id: `google-${idx}`,
      rating: gr.rating,
      review: gr.text || "⭐⭐⭐⭐⭐", // Fallback if review text is empty but rating is high
      name: gr.author_name,
      initials: gr.author_name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase(),
      serviceUsed: gr.relative_time_description, // use this field for time
      profilePhotoUrl: gr.profile_photo_url,
      isGoogle: true
    }));

    // Show Google reviews first
    displayTestimonials = [...mappedGoogleReviews, ...testimonials];
  }

  return (
    <main className="flex flex-col overflow-hidden">
      {/* ══════════════════════════════════════════════════
          HERO SECTION (Auto-playing Carousel)
         ══════════════════════════════════════════════════ */}
      <HeroCarousel hero={hero} heroImages={heroImages} config={siteConfig} />

      {/* ══════════════════════════════════════════════════
          CATEGORIES GRID
         ══════════════════════════════════════════════════ */}
      <section id="categories" className="px-2 pt-6 pb-2 sm:px-8 sm:py-10 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            heading={categoriesSection.heading}
          // subtitle={categoriesSection.subtitle}
          />

          {/*
            Mobile: 2-row grid that scrolls horizontally
            — grid-auto-flow:column pushes cards across columns
            — 2 fixed rows + overflow-x-auto = horizontal 2-row carousel
            Desktop (sm+): normal responsive grid
          */}
          <div
            className="overflow-x-auto no-scrollbar -mx-2 px-2 sm:mx-0 sm:px-0
                        sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible lg:grid-cols-6"
            style={{
              // Mobile only: 2-row grid flowing right
              display: "grid" as const,
              gridTemplateRows: "repeat(2, auto)",
              gridAutoFlow: "column",
              gridAutoColumns: "max-content",
              gap: "8px",
              paddingBottom: "6px",
            } as React.CSSProperties}
          >
            {categories.map((cat: any) => (
              <div key={cat.slug} className="animate-fade-in-up w-[88px] sm:w-auto">
                <Link
                  href={`/services?category=${cat.shortId ? `${cat.slug}-${cat.shortId}` : cat.slug}`}
                  prefetch={false}
                  className="glass-card group flex flex-col items-center justify-start gap-2 rounded-xl p-2 text-center transition-all duration-300
                             active:scale-95 sm:rounded-3xl sm:gap-4 sm:p-5 h-full"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full shadow-md sm:h-24 sm:w-24 transition-transform duration-300 group-hover:scale-105">
                    {cat.imageUrl ? (
                      <Image src={cat.imageUrl} alt={cat.name} fill sizes="(max-width: 640px) 56px, 96px" className="object-cover" />
                    ) : (
                      <div className={`flex h-full w-full items-center justify-center bg-linear-to-br ${cat.gradient} text-2xl sm:text-4xl`}>
                        {cat.icon}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-center justify-center w-full grow">
                    <h3 className="text-[10px] font-bold text-(--pf-text) leading-tight sm:text-base line-clamp-2">{cat.name}</h3>
                    <p className="mt-0.5 text-[9px] text-(--pf-text-muted) sm:mt-1 sm:text-xs hidden sm:block">
                      {cat.count} {cat.count === 1 ? 'Service' : 'Services'}
                    </p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ══════════════════════════════════════════════════
          KIDS THEMES GRID (Client Component with Gender Slider)
         ══════════════════════════════════════════════════ */}
      <KidsThemesSection kidsThemes={kidsThemes} />

      {/* ══════════════════════════════════════════════════
          FEATURED SERVICES (Suspense)
         ══════════════════════════════════════════════════ */}
      {/* <section id="featured-services" className="bg-(--pf-bg-alt) px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex flex-col items-start gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-pf-accent">
              </p>
              <h2 className="text-2xl font-extrabold text-(--pf-text) sm:text-3xl lg:text-4xl">
                {featuredSection.heading}
              </h2>
            </div>
            <Link
              href={featuredSection.ctaHref}
              className="group flex items-center gap-2 text-sm font-semibold text-pf-accent transition-colors hover:text-(--pf-accent-hover)"
            >
              {featuredSection.ctaLabel}
              <ArrowRightIcon />
            </Link>
          </div>

          <Suspense fallback={
            <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 stagger-children">
              {Array.from({ length: siteConfig.featuredSection.maxItems || 3 }).map((_, i) => (
                <ServiceCardSkeleton key={i} />
              ))}
            </div>
          }>
            <FeaturedServices services={services} maxItems={siteConfig.featuredSection.maxItems || 3} />
          </Suspense>
        </div>
      </section> */}

      {/* ══════════════════════════════════════════════════
          HOW IT WORKS
         ══════════════════════════════════════════════════ */}
      {/* <section id="how-it-works" className="px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            heading={howItWorks.heading}
            subtitle={howItWorks.subtitle}
          />

          <div className="grid gap-8 sm:grid-cols-3 sm:gap-10 relative stagger-children">
            <div className="absolute left-1/6 right-1/6 top-10 hidden h-0.5 -translate-y-1/2 bg-pf-border sm:block" />

            {howItWorks.steps.map((item: any, i: number) => (
              <div key={i} className="relative z-10 flex flex-col items-center text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-2xl sm:mb-6 sm:h-20 sm:w-20 sm:text-3xl glass-panel animate-float">
                  {item.icon}
                </div>
                <span className="mb-1.5 text-xs font-black text-pf-accent sm:mb-2 sm:text-sm">{item.step}</span>
                <h3 className="mb-2 text-lg font-bold text-(--pf-text) sm:mb-3 sm:text-xl">{item.title}</h3>
                <p className="text-xs leading-relaxed text-pf-text-secondary sm:text-sm">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section> */}


      {/* ══════════════════════════════════════════════════
          STATS / TRUST
         ══════════════════════════════════════════════════ */}
      {/* <section id="stats" className="px-4 py-6 sm:px-8 sm:py-8 lg:px-12 relative">
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-[var(--pf-accent-soft)] to-transparent opacity-20 pointer-events-none blur-3xl"></div>
        <div className="mx-auto max-w-6xl rounded-3xl bg-linear-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)] p-[1px] shadow-[0_0_40px_var(--pf-accent-glow)]">
          <div className="rounded-[23px] glass-panel px-6 py-8 backdrop-blur-3xl sm:px-10 sm:py-12 relative overflow-hidden">
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-[var(--pf-accent)] rounded-full mix-blend-screen filter blur-[80px] opacity-40 animate-glow-pulse"></div>
            <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-[var(--pf-gradient-end)] rounded-full mix-blend-screen filter blur-[80px] opacity-40 animate-glow-pulse" style={{ animationDelay: '1s' }}></div>
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-8 stagger-children relative z-10">
              {stats.map((stat: any, i: number) => (
                <div key={i} className="text-center">
                  <div className="mb-1.5 text-3xl font-black bg-linear-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)] bg-clip-text text-transparent sm:mb-2 sm:text-4xl lg:text-5xl">
                    {stat.value}
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-pf-text-secondary sm:text-xs lg:text-sm">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section> */}

      {/* ══════════════════════════════════════════════════
          TESTIMONIALS
         ══════════════════════════════════════════════════ */}
      <section id="testimonials" className="bg-(--pf-bg-alt) px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            heading={testimonialsSection.heading}
            subtitle={testimonialsSection.subtitle}
          />

          {googleRating && (
            <div className="mb-6 flex flex-col items-center justify-center gap-2 sm:mb-8 animate-fade-in-up">
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black text-(--pf-text)">{googleRating}</span>
                <div className="flex text-(--pf-star-rating)">
                  {Array.from({ length: Math.round(googleRating) }).map((_, i) => (
                    <StarIcon key={`g-star-${i}`} />
                  ))}
                </div>
              </div>
              <p className="text-xs text-pf-text-secondary">Based on {googleTotalReviews} reviews</p>
              <div className="flex items-center gap-1.5 opacity-60">
                <span className="text-[10px] font-semibold uppercase tracking-wider">Powered by</span>
                <svg className="h-4 w-12" viewBox="0 0 74 24" fill="currentColor">
                  <path d="M9.7 10.3v3.7h5.6c-.2 1.6-1.9 4.7-5.6 4.7-3.4 0-6.1-2.8-6.1-6.2s2.7-6.2 6.1-6.2c1.9 0 3.2.8 3.9 1.5l2.9-2.8c-1.8-1.6-4-2.6-6.8-2.6-5.8 0-10.5 4.7-10.5 10.5S3.9 23.4 9.7 23.4c6 0 10-4.2 10-10.2 0-.7-.1-1.3-.2-1.9L9.7 10.3z" />
                  <path d="M29.5 15.8c0-3.3-2.6-6.1-6.2-6.1s-6.2 2.7-6.2 6.1 2.6 6.2 6.2 6.2 6.2-2.8 6.2-6.2zm-9.3 0c0-2.1 1.5-4.8 3.1-4.8s3.1 2.7 3.1 4.8-1.5 4.8-3.1 4.8-3.1-2.7-3.1-4.8z" />
                  <path d="M43.2 15.8c0-3.3-2.6-6.1-6.2-6.1s-6.2 2.7-6.2 6.1 2.6 6.2 6.2 6.2 6.2-2.8 6.2-6.2zm-9.3 0c0-2.1 1.5-4.8 3.1-4.8s3.1 2.7 3.1 4.8-1.5 4.8-3.1 4.8-3.1-2.7-3.1-4.8z" />
                  <path d="M57.9 10.1h-2.9v-.4c0-2.1-1.5-4.8-3.1-4.8s-3.1 2.7-3.1 4.8v.4h-2.9v13.3h2.9v-2.3h3.2c3.2 0 5.8-2.6 5.8-6.1 0-3.3-2.3-5-3.1-5.7zm-6.1 9.3c-1.6 0-3.1-2.7-3.1-4.8s1.5-4.8 3.1-4.8 3.1 2.7 3.1 4.8-1.5 4.8-3.1 4.8z" />
                  <path d="M60.7 2.4h3.1v20.9h-3.1z" />
                  <path d="M72.9 15.8c0-3.3-2.6-6.1-6.2-6.1-3.4 0-6.1 2.8-6.1 6.1 0 3.4 2.6 6.2 6.2 6.2 3.1 0 5-1.9 5.8-3l-2.4-1.6c-.7 1.1-1.8 1.9-3.4 1.9-1.5 0-2.4-.7-3-2.1l8.3-3.4-.2-.5zm-9.1-.5c0-2.1 1.7-4.8 3-4.8.9 0 1.7.5 2 1.1l-5 2.1c0 1.1 0 1.6 0 1.6z" />
                </svg>
              </div>
            </div>
          )}

          {/* Horizontal scroll on mobile, grid on larger */}
          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-4 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:pb-0 lg:grid-cols-4 px-4 -mx-4 sm:px-0 sm:mx-0">
            {displayTestimonials.map((test: any) => (
              <div
                key={test.id}
                className="glass-card snap-center flex min-w-70 flex-none flex-col rounded-3xl p-6 transition-all duration-400
                           sm:min-w-0 sm:flex-auto animate-fade-in-up"
              >
                {/* Stars */}
                <div className="mb-3 flex items-center gap-1 text-(--pf-star-rating) sm:mb-4">
                  {Array.from({ length: test.rating }).map((_, i) => (
                    <StarIcon key={i} />
                  ))}
                </div>

                {/* Review */}
                <p className="mb-4 flex-1 text-xs italic leading-relaxed text-pf-text-secondary sm:mb-6 sm:text-sm">
                  &ldquo;{test.review}&rdquo;
                </p>

                {/* Author */}
                <div className="mt-auto flex items-center gap-3 border-t border-(--pf-border) pt-3 sm:pt-4">
                  {test.profilePhotoUrl ? (
                    <img src={test.profilePhotoUrl} alt={test.name} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-md sm:h-10 sm:w-10 object-cover" />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-(--pf-gradient-start) to-(--pf-gradient-end) text-[10px] font-bold text-white shadow-md sm:h-10 sm:w-10 sm:text-xs">
                      {test.initials}
                    </div>
                  )}
                  <div>
                    <h4 className="text-xs font-bold text-(--pf-text) sm:text-sm">{test.name}</h4>
                    <p className="text-[10px] text-(--pf-text-muted)">{test.serviceUsed}</p>
                  </div>
                  {test.isGoogle && (
                    <div className="ml-auto opacity-70" title="Google Review">
                      <svg className="h-5 w-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          CTA BANNER
         ══════════════════════════════════════════════════ */}
      <section id="cta-banner" className="px-4 py-8 sm:px-8 sm:py-12 lg:px-12 relative z-10">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-(--pf-text) text-(--pf-text-inverse) shadow-2xl relative border border-white/10 glass-panel">
          {/* Decorative blurs */}
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-linear-to-br from-(--pf-gradient-start) to-(--pf-gradient-end) opacity-40 blur-3xl animate-glow-pulse" />
          <div className="absolute -left-20 -bottom-20 h-80 w-80 rounded-full bg-linear-to-tr from-(--pf-gradient-end) to-(--pf-gradient-start) opacity-40 blur-3xl animate-glow-pulse" style={{ animationDelay: '1.5s' }} />

          <div className="relative z-10 px-5 py-8 text-center sm:px-10 sm:py-12 lg:px-20 animate-fade-in-up">
            <h2 className="mb-4 text-2xl font-black sm:mb-6 sm:text-3xl lg:text-4xl xl:text-5xl">
              {ctaBanner.heading}
            </h2>
            <p className="mb-8 mx-auto max-w-2xl text-sm opacity-80 sm:mb-10 sm:text-base lg:text-lg">
              {ctaBanner.description}
            </p>
            <a
              href={getWhatsAppUrlSimple(siteConfig)}
              target="_blank"
              rel="noopener noreferrer"
              id="cta-banner-whatsapp"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-linear-to-r from-(--pf-gradient-start) to-(--pf-gradient-end)
                         px-6 py-3.5 text-sm font-bold text-white shadow-xl transition-all duration-300 hover:scale-105
                         active:scale-95 sm:px-8 sm:py-4 sm:text-base"
            >
              <WhatsAppIcon />
              {ctaBanner.ctaLabel}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
