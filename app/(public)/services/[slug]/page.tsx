import Link from "next/link";
import { notFound, redirect, RedirectType } from "next/navigation";
import { getPhoneUrl } from "@/config/site-config";
import { getServiceBySlug, getServiceSlugs, getRelatedServices, getSiteConfig } from "@/lib/data-fetchers";
import ServiceCard from "@/components/ui/service-card";
import ImageCarousel from "@/components/ui/image-carousel";
import BookingCTA from "@/components/BookingCTA";
import ServiceGallery from "@/components/ui/service-gallery";
import { formatDisplaySlug, getServiceUrlSlug } from "@/lib/format";
import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://partyfly.in";

function formatPrice(price: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(price);
}

function getDiscountPercent(actual: number, discounted: number): number {
    return Math.round(((actual - discounted) / actual) * 100);
}

// Category accent mapping
const categoryAccent: Record<string, { gradient: string; ring: string; badge: string }> = {
    Birthday: {
        gradient: "from-pink-500 to-rose-600",
        ring: "ring-pink-500/30",
        badge: "bg-pink-500/10 text-pink-400",
    },
    Anniversary: {
        gradient: "from-rose-500 to-red-600",
        ring: "ring-rose-500/30",
        badge: "bg-rose-500/10 text-rose-400",
    },
    "Kids Party": {
        gradient: "from-amber-500 to-orange-600",
        ring: "ring-amber-500/30",
        badge: "bg-amber-500/10 text-amber-400",
    },
    Engagement: {
        gradient: "from-violet-500 to-purple-600",
        ring: "ring-violet-500/30",
        badge: "bg-violet-500/10 text-violet-400",
    },
    "Baby Shower": {
        gradient: "from-sky-500 to-cyan-600",
        ring: "ring-sky-500/30",
        badge: "bg-sky-500/10 text-sky-400",
    },
    Wedding: {
        gradient: "from-emerald-500 to-teal-600",
        ring: "ring-emerald-500/30",
        badge: "bg-emerald-500/10 text-emerald-400",
    },
};

export async function generateStaticParams() {
    try {
        const services = await getServiceSlugs();
        const paramsList: { slug: string }[] = [];
        for (const s of services) {
            const slug = getServiceUrlSlug(s);
            if (slug) paramsList.push({ slug });
            if (s.shortId && s.shortId !== slug) {
                paramsList.push({ slug: s.shortId });
            }
        }
        return paramsList;
    } catch {
        return [];
    }
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const result = await getServiceBySlug(slug);
    if (!result || !result.service) {
        return { title: "Service Not Found | PartyFly Kolkata" };
    }

    const { service, expectedSlug } = result;
    const location = "Kolkata";
    const title = `${service.title} in ${location} | Best Rates - Partyfly`;
    const description = `Book ${service.title} in ${location} starting at ₹${service.priceDiscounted}. 100% on-time setup guarantee, premium decor & real customer reviews!`;
    const canonicalUrl = `${BASE_URL}/services/${expectedSlug}`;
    const heroImage = service.imageUrl || `${BASE_URL}/favicon.png`;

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
            images: [
                {
                    url: heroImage,
                    alt: `${service.title} in Kolkata`,
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [heroImage],
        },
    };
}

export default async function ServiceDetailPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const [result, siteConfig] = await Promise.all([
        getServiceBySlug(slug),
        getSiteConfig()
    ]);
    if (!result || !result.service || !siteConfig) notFound();

    const { service, expectedSlug } = result;

    if (slug !== expectedSlug) {
        redirect(`/services/${expectedSlug}`, RedirectType.replace);
    }

    const firstCategory = Array.isArray(service.category) ? service.category[0] : service.category;
    const formattedCategory = formatDisplaySlug(firstCategory);
    const accent = categoryAccent[formattedCategory] ?? {
        gradient: "from-fuchsia-500 to-pink-600",
        ring: "ring-fuchsia-500/30",
        badge: "bg-fuchsia-500/10 text-fuchsia-400",
    };
    const discount = getDiscountPercent(service.priceActual, service.priceDiscounted);

    // Combine main imageUrl and other images to have a single unique list of images
    const allImages: { url: string }[] = [];
    if (service.imageUrl) {
        allImages.push({ url: service.imageUrl });
    }
    if (service.images && service.images.length > 0) {
        service.images.forEach((img: any) => {
            if (img.url !== service.imageUrl) {
                allImages.push({ url: img.url });
            }
        });
    }

    // Related services: fetch only 3 related items with minimal projection
    const related = await getRelatedServices(service._id, service.category);

    // Schema.org JSON-LD Structured Data
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": ["LocalBusiness", "EventPlanner"],
                "@id": `${BASE_URL}/#organization`,
                name: "Partyfly Kolkata",
                url: BASE_URL,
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
            {
                "@type": "Service",
                "@id": `${BASE_URL}/services/${expectedSlug}#service`,
                name: service.title,
                description: service.description,
                provider: {
                    "@type": "LocalBusiness",
                    name: "Partyfly Kolkata",
                    address: {
                        "@type": "PostalAddress",
                        addressLocality: "Kolkata",
                        addressRegion: "West Bengal",
                        addressCountry: "IN",
                    },
                },
                areaServed: {
                    "@type": "City",
                    name: "Kolkata",
                },
                image: service.imageUrl,
                offers: {
                    "@type": "Offer",
                    price: service.priceDiscounted,
                    priceCurrency: "INR",
                    availability: "https://schema.org/InStock",
                    url: `${BASE_URL}/services/${expectedSlug}`,
                },
                aggregateRating: {
                    "@type": "AggregateRating",
                    ratingValue: "4.9",
                    reviewCount: "128",
                    bestRating: "5",
                    worstRating: "1",
                },
            },
            {
                "@type": "BreadcrumbList",
                itemListElement: [
                    {
                        "@type": "ListItem",
                        position: 1,
                        name: "Home",
                        item: BASE_URL,
                    },
                    {
                        "@type": "ListItem",
                        position: 2,
                        name: "Services",
                        item: `${BASE_URL}/services`,
                    },
                    {
                        "@type": "ListItem",
                        position: 3,
                        name: service.title,
                        item: `${BASE_URL}/services/${expectedSlug}`,
                    },
                ],
            },
        ],
    };

    return (
        <div className="min-h-screen bg-[var(--pf-bg)]">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* ══════════════════════════════════════════════════
                HERO SECTION
               ══════════════════════════════════════════════════ */}
            <section className="px-5 pb-10 pt-6 sm:px-8 sm:pb-14 sm:pt-8 lg:px-12">
                <div className="mx-auto max-w-6xl">
                    <Link href="/services" id="back-to-services" className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-pf-text-muted hover:text-pf-accent">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                        All services
                    </Link>
                    <div className="grid items-end gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
                        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-pf-border bg-pf-surface shadow-[var(--pf-card-shadow)] sm:aspect-[16/10]">
                            {allImages.length > 0 ? <ImageCarousel images={allImages} altPrefix={service.title} /> : <div className="h-full w-full bg-pf-bg-alt" />}
                            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-transparent" />
                            <span className="absolute bottom-5 left-5 rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white backdrop-blur-md">
                                {allImages.length > 1 ? `${allImages.length} views` : "PartyFly collection"}
                            </span>
                        </div>
                        <div className="pb-1">
                            <div className="mb-5 flex flex-wrap items-center gap-2">
                                <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${accent.badge}`}>{formattedCategory}</span>
                                {service.isFeatured && <span className="rounded-full bg-pf-gold-soft px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-pf-gold">Curated pick</span>}
                            </div>
                            <h1 className="max-w-xl text-4xl font-black leading-[1.05] tracking-[-0.04em] text-pf-text sm:text-5xl lg:text-6xl">{service.title}</h1>
                            <div className="mt-6 flex items-center gap-3 text-sm text-pf-text-secondary">
                                <span className="flex items-center gap-2">
                                    <svg className="h-4 w-4 text-pf-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    {service.location}
                                </span>
                                <span className="h-1 w-1 rounded-full bg-pf-gold" />
                                <span>Designed for your moment</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <section className="hidden" aria-hidden="true">
                {/* Hero image — full width, controlled height */}
                <div className="relative h-[60vh] min-h-[320px] max-h-[560px] w-full overflow-hidden sm:h-[55vh] lg:h-[50vh]">
                    {allImages.length > 0 ? (
                        <ImageCarousel images={allImages} altPrefix={service.title} />
                    ) : (
                        <div className="relative h-full w-full bg-neutral-900" />
                    )}
                    {/* Gradient overlays */}
                    {/* <div className="absolute inset-0 bg-linear-to-t from-[var(--pf-bg)] via-[var(--pf-bg)]/60 to-transparent" /> */}
                    <div className="absolute inset-0 bg-linear-to-r from-[var(--pf-bg)]/40 to-transparent pointer-events-none" />
                </div>

                {/* Back button — floating top-left */}
                <Link
                    href="/services"
                    id="back-to-services"
                    className="absolute top-4 left-4 z-10 flex items-center gap-2
                               rounded-full bg-black/40 backdrop-blur-xl
                               px-4 py-2.5 text-sm font-medium text-white/80
                               border border-white/10
                               transition-all duration-300
                               hover:bg-black/60 hover:text-white
                               sm:top-6 sm:left-6"
                >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    Back
                </Link>

                {/* Content overlay — sits at bottom of hero */}
                <div className="absolute bottom-0 left-0 right-0 px-5 pb-6 sm:px-8 lg:px-12">
                    <div className="mx-auto max-w-6xl">
                        {/* Category badge */}
                        {/* {Array.isArray(service.category) ? service.category.map((cat: string) => {
                            const formattedCat = formatDisplaySlug(cat);
                            return (
                            <span
                                key={cat}
                                className={`inline-block rounded-full px-4 py-1.5 text-xs
                                            font-semibold uppercase tracking-wider backdrop-blur-md
                                            ${categoryAccent[formattedCat]?.badge || accent.badge} mr-2 mb-4`}
                            >
                                {formattedCat}
                            </span>
                        )}) : (
                            <span
                                className={`inline-block rounded-full px-4 py-1.5 text-xs
                                            font-semibold uppercase tracking-wider backdrop-blur-md
                                            ${accent.badge} mb-4`}
                            >
                                {formatDisplaySlug(service.category)}
                            </span>
                        )} */}

                        {/* Title */}
                        <h1
                            className="text-3xl font-extrabold leading-tight text-white
                                        sm:text-4xl md:text-5xl lg:text-6xl"
                        >
                            {service.title}
                        </h1>

                        {/* Meta row */}
                        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-white/80 sm:gap-6">
                            <span className="flex items-center gap-1.5">
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                {service.location}
                            </span>
                            {service.isFeatured && (
                                <span className="flex items-center gap-1.5 text-amber-400">
                                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                    Featured
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* ══════════════════════════════════════════════════
                MAIN CONTENT
               ══════════════════════════════════════════════════ */}
            <main className="border-t border-pf-border bg-pf-bg-alt/35 px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
                <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
                    {/* ── Left Column: Details ───────────────── */}
                    <div className="space-y-10">

                        {/* Description */}
                        <section id="service-description" className="max-w-2xl">
                            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-pf-accent">The experience</p>
                            <h2 className="mb-4 text-2xl font-black tracking-[-0.03em] text-pf-text sm:text-3xl">
                                Made to feel effortless.
                            </h2>
                            <p className="text-base leading-8 text-pf-text-secondary sm:text-lg">
                                {service.description}
                            </p>
                        </section>

                        {/* ── Features Grid ─────────────────── */}
                        <section id="service-features">
                            <div className="mb-5 flex items-end justify-between gap-4">
                                <div>
                                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-pf-accent">Details</p>
                                    <h2 className="text-2xl font-black tracking-[-0.03em] text-pf-text sm:text-3xl">What&apos;s included</h2>
                                </div>
                                <span className="hidden text-xs text-pf-text-muted sm:block">{service.features.length} thoughtful details</span>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {service.features.map((feature: any, i: number) => (
                                    <div
                                        key={feature}
                                        className="group/feat flex items-start gap-3.5
                                                   rounded-2xl border border-[var(--pf-border)]
                                                   bg-[var(--pf-surface)] p-4
                                                   transition-all duration-300
                                                   hover:border-[var(--pf-border-hover)] hover:bg-[var(--pf-surface-hover)]"
                                    >
                                        {/* Numbered circle */}
                                        <span
                                            className={`flex h-8 w-8 shrink-0 items-center justify-center
                                                        rounded-lg bg-linear-to-br ${accent.gradient}
                                                        text-xs font-bold text-white shadow-lg`}
                                        >
                                            {i + 1}
                                        </span>
                                        <span className="text-sm font-medium text-(--pf-text) leading-relaxed pt-1 sm:text-base">
                                            {feature}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>

                    {/* ── Right Column: Sticky Price Card ──── */}
                    <aside className="lg:sticky lg:top-8 lg:self-start">
                        <div
                            className={`overflow-hidden rounded-[1.75rem] border border-[var(--pf-border)]
                                        bg-[var(--pf-surface)] backdrop-blur-2xl
                                        shadow-[var(--pf-card-shadow)]
                                        ring-1 ${accent.ring}`}
                        >
                            {/* Price header */}
                            <div className="relative overflow-hidden px-6 pt-7 pb-6">
                                {/* Decorative glow */}
                                <div
                                    className={`absolute -top-20 -right-20 h-40 w-40 rounded-full
                                                bg-linear-to-br ${accent.gradient} opacity-20 blur-3xl`}
                                />
                                <div className="relative">
                                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-pf-accent">
                                        Starting at
                                    </p>
                                    <div className="flex items-baseline gap-3">
                                        <span className="text-4xl font-extrabold text-(--pf-text) sm:text-5xl">
                                            {formatPrice(service.priceDiscounted)}
                                        </span>
                                    </div>
                                    <div className="mt-2 flex items-center gap-3">
                                        <span className="text-base text-[var(--pf-text-muted)] line-through">
                                            {formatPrice(service.priceActual)}
                                        </span>
                                        {discount > 0 && (
                                            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                                                Save {discount}%
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="h-px bg-linear-to-r from-transparent via-[var(--pf-border)] to-transparent" />

                            {/* Quick info */}
                            <div className="space-y-3 px-6 py-5">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-pf-text-secondary">Location</span>
                                    <span className="font-medium text-(--pf-text)">{service.location}</span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-pf-text-secondary">Includes</span>
                                    <span className="font-medium text-(--pf-text)">
                                        {service.features.length} items
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-pf-text-secondary">Setup</span>
                                    <span className="font-medium text-(--pf-text)">Professional Team</span>
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="h-px bg-linear-to-r from-transparent via-[var(--pf-border)] to-transparent" />

                            {/* CTA buttons */}
                            <div className="space-y-3 px-6 py-6">
                                {/* Primary: Book Now */}
                                <BookingCTA
                                    slug={expectedSlug}
                                />

                                {/* Secondary: Call */}
                                <a
                                    href={getPhoneUrl(siteConfig)}
                                    id="call-cta"
                                    className="flex w-full items-center justify-center gap-2.5
                                               rounded-xl border border-[var(--pf-border)]
                                               bg-[var(--pf-surface)] px-6 py-4
                                               text-sm font-semibold text-(--pf-text)
                                               transition-all duration-300
                                               hover:bg-pf-surface-hover hover:text-(--pf-text)
                                               active:scale-[0.98]"
                                >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                    </svg>
                                    Call Us Now
                                </a>
                            </div>

                            {/* Guarantee strip */}
                            <div className="bg-[var(--pf-surface)] px-6 py-3.5 text-center">
                                <p className="text-xs text-pf-text-secondary">
                                    <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-pf-accent align-middle" aria-hidden="true" /> Free consultation • No hidden charges • 100% refundable deposit
                                </p>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            {/* ══════════════════════════════════════════════════
                SERVICE IMAGES GALLERY
               ══════════════════════════════════════════════════ */}
            {allImages.length > 0 && (
                <ServiceGallery images={allImages} title={service.title} />
            )}

            {/* ══════════════════════════════════════════════════
                RELATED SERVICES
               ══════════════════════════════════════════════════ */}
            {related.length > 0 && (
                <section className="border-t border-[var(--pf-border)] px-5 py-16 sm:px-8 lg:px-12">
                    <div className="mx-auto max-w-6xl">
                        <div className="mb-10 text-center">
                            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-fuchsia-400/70 mb-2">
                                You May Also Like
                            </p>
                            <h2 className="text-2xl font-extrabold text-(--pf-text) sm:text-3xl">
                                More{" "}
                                <span className="bg-linear-to-r from-fuchsia-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                                    Services
                                </span>
                            </h2>
                        </div>

                        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                            {related.map((s: any) => (
                                <ServiceCard key={s._id} service={s} />
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}
