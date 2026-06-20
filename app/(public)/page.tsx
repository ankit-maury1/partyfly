import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { categories } from "@/data/categories";
import { testimonials } from "@/data/testimonials";
import { services } from "@/data/services";
import ServiceCard from "@/components/ui/service-card";
import { ServiceCardSkeleton } from "@/components/ui/skeleton";

// Simulate network delay for Featured Services
async function FeaturedServices() {
  // In real app, this would be a DB call
  const featured = services.filter((s) => s.isActive && s.isFeatured).slice(0, 3);
  return (
    <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
      {featured.map((service) => (
        <ServiceCard key={service._id} service={service} />
      ))}
    </div>
  );
}

export default function Home() {
  const heroImages = services.slice(0, 5).map((s) => ({ url: s.imageUrl, title: s.title }));

  return (
    <main className="flex flex-col overflow-hidden">
      {/* ══════════════════════════════════════════════════
          HERO SECTION (Horizontal Scroll Carousel)
         ══════════════════════════════════════════════════ */}
      <section className="relative h-[85vh] min-h-[500px] w-full overflow-hidden bg-[var(--pf-bg)]">
        {/* Carousel Container */}
        <div className="flex h-full w-full snap-x snap-mandatory overflow-x-auto no-scrollbar scroll-smooth">
          {heroImages.map((img, index) => (
            <div key={index} className="relative h-full w-full flex-none snap-center">
              <Image
                src={img.url}
                alt={img.title}
                fill
                priority={index === 0}
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
            </div>
          ))}
        </div>

        {/* Hero Overlay Content */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-end px-5 pb-16 sm:px-10 lg:px-16 lg:pb-24">
          <div className="pointer-events-auto max-w-4xl animate-fade-in-up">
            <span className="mb-4 inline-block rounded-full bg-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white backdrop-blur-md">
              Jamshedpur's Premium Decor
            </span>
            <h1 className="mb-6 text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-7xl">
              Turn Your Special Moments into{" "}
              <span className="bg-gradient-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)] bg-clip-text text-transparent">
                Masterpieces
              </span>
            </h1>
            <p className="mb-10 max-w-2xl text-base text-white/80 sm:text-lg lg:text-xl">
              From intimate birthdays to grand weddings, we craft stunning, Instagram-worthy experiences that you'll remember forever.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/services"
                className="rounded-xl bg-gradient-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)]
                           px-8 py-4 text-sm font-bold text-white shadow-lg shadow-[var(--pf-accent-glow)]
                           transition-all duration-300 hover:scale-105 hover:shadow-xl active:scale-95"
              >
                Explore Services
              </Link>
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/20 bg-white/10 px-8 py-4 text-sm font-bold text-white
                           backdrop-blur-md transition-all duration-300 hover:bg-white/20 active:scale-95"
              >
                Book via WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* Scroll indicator dots (visual only for now) */}
        <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2">
          {heroImages.map((_, i) => (
            <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === 0 ? "w-6 bg-white" : "w-1.5 bg-white/40"}`} />
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          CATEGORIES GRID
         ══════════════════════════════════════════════════ */}
      <section className="px-5 py-20 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-extrabold sm:text-4xl">What Are You Celebrating?</h2>
            <p className="mx-auto max-w-2xl text-[var(--pf-text-secondary)]">Choose from our curated themes or customize your own.</p>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-6">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/services?category=${cat.slug}`}
                className="group flex flex-col items-center gap-4 rounded-2xl border border-[var(--pf-border)]
                           bg-[var(--pf-surface)] p-6 text-center transition-all duration-300
                           hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-surface-hover)] hover:-translate-y-1 hover:shadow-lg"
              >
                <div className={`flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br ${cat.gradient} text-2xl shadow-lg`}>
                  {cat.icon}
                </div>
                <div>
                  <h3 className="font-bold text-[var(--pf-text)]">{cat.name}</h3>
                  <p className="mt-1 text-xs text-[var(--pf-text-muted)]">{cat.count}+ Themes</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          FEATURED SERVICES (Suspense)
         ══════════════════════════════════════════════════ */}
      <section className="bg-[var(--pf-bg-alt)] px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col items-center justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--pf-accent)]">Handpicked for you</p>
              <h2 className="text-3xl font-extrabold sm:text-4xl">Featured Services</h2>
            </div>
            <Link
              href="/services"
              className="group flex items-center gap-2 text-sm font-semibold text-[var(--pf-accent)] transition-colors hover:text-[var(--pf-accent-hover)]"
            >
              View All Services
              <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>
          
          <Suspense fallback={
            <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
              {[1, 2, 3].map((i) => <ServiceCardSkeleton key={i} />)}
            </div>
          }>
            <FeaturedServices />
          </Suspense>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          HOW IT WORKS
         ══════════════════════════════════════════════════ */}
      <section className="px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-extrabold sm:text-4xl">How It Works</h2>
            <p className="mx-auto max-w-2xl text-[var(--pf-text-secondary)]">Three simple steps to your perfect celebration.</p>
          </div>

          <div className="grid gap-12 sm:grid-cols-3 relative">
            {/* Connecting Line (Desktop) */}
            <div className="absolute left-1/6 right-1/6 top-10 hidden h-0.5 -translate-y-1/2 bg-[var(--pf-border)] sm:block" />

            {[
              { step: "01", title: "Browse & Select", desc: "Explore our curated themes and select the perfect decor package for your event.", icon: "🔍" },
              { step: "02", title: "Book via WhatsApp", desc: "Confirm your date, share specific requirements, and complete booking directly.", icon: "💬" },
              { step: "03", title: "We Decorate, You Celebrate", desc: "Our expert team arrives on time, sets up the magic, and ensures a flawless experience.", icon: "✨" },
            ].map((item, i) => (
              <div key={i} className="relative z-10 flex flex-col items-center text-center">
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--pf-surface)] border border-[var(--pf-border)] shadow-xl text-3xl">
                  {item.icon}
                </div>
                <span className="mb-2 text-sm font-black text-[var(--pf-accent)]">{item.step}</span>
                <h3 className="mb-3 text-xl font-bold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--pf-text-secondary)]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          STATS / TRUST
         ══════════════════════════════════════════════════ */}
      <section className="px-5 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl rounded-3xl bg-gradient-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)] p-1">
          <div className="rounded-[23px] bg-[var(--pf-surface)] px-8 py-12 backdrop-blur-3xl sm:px-12 sm:py-16">
            <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
              {[
                { label: "Happy Clients", value: "500+" },
                { label: "Unique Themes", value: "50+" },
                { label: "Star Rating", value: "4.9/5" },
                { label: "Satisfaction", value: "100%" },
              ].map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="mb-2 text-4xl font-black bg-gradient-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)] bg-clip-text text-transparent sm:text-5xl">{stat.value}</div>
                  <div className="text-sm font-semibold uppercase tracking-wider text-[var(--pf-text-secondary)]">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          TESTIMONIALS
         ══════════════════════════════════════════════════ */}
      <section className="bg-[var(--pf-bg-alt)] px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-extrabold sm:text-4xl">Client Love</h2>
            <p className="mx-auto max-w-2xl text-[var(--pf-text-secondary)]">Don't just take our word for it.</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((test) => (
              <div key={test.id} className="flex flex-col rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-6 shadow-sm transition-hover duration-300 hover:shadow-lg">
                <div className="mb-4 flex items-center gap-1 text-[#f59e0b]">
                  {Array.from({ length: test.rating }).map((_, i) => (
                    <svg key={i} className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                  ))}
                </div>
                <p className="mb-6 flex-1 text-sm italic leading-relaxed text-[var(--pf-text-secondary)]">"{test.review}"</p>
                <div className="mt-auto flex items-center gap-3 border-t border-[var(--pf-border)] pt-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)] text-xs font-bold text-white shadow-md">
                    {test.initials}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[var(--pf-text)]">{test.name}</h4>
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
      <section className="px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-[var(--pf-text)] text-[var(--pf-text-inverse)] shadow-2xl relative">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)] opacity-30 blur-3xl" />
          <div className="absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-gradient-to-tr from-[var(--pf-gradient-end)] to-[var(--pf-gradient-start)] opacity-30 blur-3xl" />
          
          <div className="relative z-10 px-6 py-16 text-center sm:px-12 sm:py-20 lg:px-20">
            <h2 className="mb-6 text-3xl font-black sm:text-4xl lg:text-5xl">Ready to plan your dream event?</h2>
            <p className="mb-10 mx-auto max-w-2xl text-lg opacity-80">Contact us today for a free consultation and let's bring your vision to life.</p>
            <a
              href="https://wa.me/919876543210"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)] px-8 py-4 text-base font-bold text-white shadow-xl transition-all duration-300 hover:scale-105"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
