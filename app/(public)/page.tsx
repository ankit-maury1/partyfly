import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { categories, testimonials, services } from "@/data";
import { siteConfig, getWhatsAppUrl, getWhatsAppUrlSimple } from "@/config/site-config";
import ServiceCard from "@/components/ui/service-card";
import { ServiceCardSkeleton } from "@/components/ui/skeleton";
import HeroCarousel from "@/components/ui/hero-carousel";

// ── Featured Services (async server component) ────────
async function FeaturedServices() {
  const featured = services
    .filter((s) => s.isActive && s.isFeatured)
    .slice(0, siteConfig.featuredSection.maxItems);

  return (
    <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
      {featured.map((service) => (
        <ServiceCard key={service._id} service={service} />
      ))}
    </div>
  );
}

// ── Reusable Section Heading ──────────────────────────
function SectionHeading({
  label,
  heading,
  subtitle,
  center = true,
}: {
  label?: string;
  heading: string;
  subtitle?: string;
  center?: boolean;
}) {
  return (
    <div className={center ? "mb-12 text-center" : "mb-12"}>
      {label && (
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--pf-accent)]">
          {label}
        </p>
      )}
      <h2 className="mb-4 text-2xl font-extrabold text-[var(--pf-text)] sm:text-3xl lg:text-4xl">
        {heading}
      </h2>
      {subtitle && (
        <p className="mx-auto max-w-2xl text-sm text-[var(--pf-text-secondary)] sm:text-base">
          {subtitle}
        </p>
      )}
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
export default function Home() {
  const { hero, categoriesSection, featuredSection, howItWorks, stats, testimonialsSection, ctaBanner } = siteConfig;
  const heroImages = services.slice(0, 5).map((s) => ({ url: s.imageUrl, title: s.title }));

  return (
    <main className="flex flex-col overflow-hidden">
      {/* ══════════════════════════════════════════════════
          HERO SECTION (Auto-playing Carousel)
         ══════════════════════════════════════════════════ */}
      <HeroCarousel hero={hero} heroImages={heroImages} />

      {/* ══════════════════════════════════════════════════
          CATEGORIES GRID
         ══════════════════════════════════════════════════ */}
      <section id="categories" className="px-4 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            heading={categoriesSection.heading}
            subtitle={categoriesSection.subtitle}
          />

          {/* Horizontal scroll on mobile, grid on larger screens */}
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-6 lg:gap-6">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/services?category=${cat.slug}`}
                className="group flex min-w-[130px] flex-none flex-col items-center gap-3 rounded-2xl border border-[var(--pf-border)]
                           bg-[var(--pf-surface)] p-4 text-center transition-all duration-300
                           hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-surface-hover)] hover:-translate-y-1 hover:shadow-lg
                           active:scale-95 sm:min-w-0 sm:flex-auto sm:gap-4 sm:p-6"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br ${cat.gradient} text-xl shadow-lg sm:h-14 sm:w-14 sm:text-2xl`}>
                  {cat.icon}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--pf-text)] sm:text-base">{cat.name}</h3>
                  <p className="mt-0.5 text-[10px] text-[var(--pf-text-muted)] sm:mt-1 sm:text-xs">{cat.count}+ Themes</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          FEATURED SERVICES (Suspense)
         ══════════════════════════════════════════════════ */}
      <section id="featured-services" className="bg-[var(--pf-bg-alt)] px-4 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col items-start gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--pf-accent)]">
                {featuredSection.label}
              </p>
              <h2 className="text-2xl font-extrabold text-[var(--pf-text)] sm:text-3xl lg:text-4xl">
                {featuredSection.heading}
              </h2>
            </div>
            <Link
              href={featuredSection.ctaHref}
              className="group flex items-center gap-2 text-sm font-semibold text-[var(--pf-accent)] transition-colors hover:text-[var(--pf-accent-hover)]"
            >
              {featuredSection.ctaLabel}
              <ArrowRightIcon />
            </Link>
          </div>

          <Suspense fallback={
            <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
              {Array.from({ length: siteConfig.featuredSection.maxItems }).map((_, i) => (
                <ServiceCardSkeleton key={i} />
              ))}
            </div>
          }>
            <FeaturedServices />
          </Suspense>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          HOW IT WORKS
         ══════════════════════════════════════════════════ */}
      <section id="how-it-works" className="px-4 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            heading={howItWorks.heading}
            subtitle={howItWorks.subtitle}
          />

          <div className="grid gap-10 sm:grid-cols-3 sm:gap-12 relative">
            {/* Connecting Line (Desktop) */}
            <div className="absolute left-1/6 right-1/6 top-10 hidden h-0.5 -translate-y-1/2 bg-[var(--pf-border)] sm:block" />

            {howItWorks.steps.map((item, i) => (
              <div key={i} className="relative z-10 flex flex-col items-center text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--pf-surface)] border border-[var(--pf-border)] shadow-xl text-2xl sm:mb-6 sm:h-20 sm:w-20 sm:text-3xl">
                  {item.icon}
                </div>
                <span className="mb-1.5 text-xs font-black text-[var(--pf-accent)] sm:mb-2 sm:text-sm">{item.step}</span>
                <h3 className="mb-2 text-lg font-bold text-[var(--pf-text)] sm:mb-3 sm:text-xl">{item.title}</h3>
                <p className="text-xs leading-relaxed text-[var(--pf-text-secondary)] sm:text-sm">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          STATS / TRUST
         ══════════════════════════════════════════════════ */}
      <section id="stats" className="px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-6xl rounded-3xl bg-gradient-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)] p-1">
          <div className="rounded-[23px] bg-[var(--pf-surface)] px-6 py-10 backdrop-blur-3xl sm:px-12 sm:py-16">
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-8">
              {stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="mb-1.5 text-3xl font-black bg-gradient-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)] bg-clip-text text-transparent sm:mb-2 sm:text-4xl lg:text-5xl">
                    {stat.value}
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--pf-text-secondary)] sm:text-xs lg:text-sm">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          TESTIMONIALS
         ══════════════════════════════════════════════════ */}
      <section id="testimonials" className="bg-[var(--pf-bg-alt)] px-4 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            heading={testimonialsSection.heading}
            subtitle={testimonialsSection.subtitle}
          />

          {/* Horizontal scroll on mobile, grid on larger */}
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
            {testimonials.map((test) => (
              <div
                key={test.id}
                className="flex min-w-[280px] flex-none flex-col rounded-2xl border border-[var(--pf-border)]
                           bg-[var(--pf-surface)] p-5 shadow-sm transition-all duration-300 hover:shadow-lg
                           sm:min-w-0 sm:flex-auto sm:p-6"
              >
                {/* Stars */}
                <div className="mb-3 flex items-center gap-1 text-[var(--pf-star-rating)] sm:mb-4">
                  {Array.from({ length: test.rating }).map((_, i) => (
                    <StarIcon key={i} />
                  ))}
                </div>

                {/* Review */}
                <p className="mb-4 flex-1 text-xs italic leading-relaxed text-[var(--pf-text-secondary)] sm:mb-6 sm:text-sm">
                  &ldquo;{test.review}&rdquo;
                </p>

                {/* Author */}
                <div className="mt-auto flex items-center gap-3 border-t border-[var(--pf-border)] pt-3 sm:pt-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)] text-[10px] font-bold text-white shadow-md sm:h-10 sm:w-10 sm:text-xs">
                    {test.initials}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[var(--pf-text)] sm:text-sm">{test.name}</h4>
                    <p className="text-[10px] text-[var(--pf-text-muted)]">{test.serviceUsed}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          CTA BANNER
         ══════════════════════════════════════════════════ */}
      <section id="cta-banner" className="px-4 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-[var(--pf-text)] text-[var(--pf-text-inverse)] shadow-2xl relative">
          {/* Decorative blurs */}
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)] opacity-30 blur-3xl" />
          <div className="absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-gradient-to-tr from-[var(--pf-gradient-end)] to-[var(--pf-gradient-start)] opacity-30 blur-3xl" />

          <div className="relative z-10 px-5 py-12 text-center sm:px-12 sm:py-20 lg:px-20">
            <h2 className="mb-4 text-2xl font-black sm:mb-6 sm:text-3xl lg:text-4xl xl:text-5xl">
              {ctaBanner.heading}
            </h2>
            <p className="mb-8 mx-auto max-w-2xl text-sm opacity-80 sm:mb-10 sm:text-base lg:text-lg">
              {ctaBanner.description}
            </p>
            <a
              href={getWhatsAppUrlSimple()}
              target="_blank"
              rel="noopener noreferrer"
              id="cta-banner-whatsapp"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)]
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
