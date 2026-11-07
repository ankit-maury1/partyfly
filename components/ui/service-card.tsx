import Link from "next/link";
import SafeImage from "./safe-image";
import { formatDisplaySlug, getServiceUrlSlug } from "@/lib/format";
import type { IService } from "@/types";

export interface ServiceCardProps {
    service: Partial<IService> & {
        _id?: string;
        title: string;
        priceActual: number;
        priceDiscounted: number;
        imageUrl?: string;
        gallery?: Array<{ url: string; deleteUrl?: string }>;
        images?: Array<{ url: string; deleteUrl?: string }>;
        rating?: number;
        reviewCount?: number;
    };
}

function formatPrice(price: number): string {
    const numericPrice = typeof price === "number" && !isNaN(price) ? price : 0;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(numericPrice);
}

function getDiscountPercent(actual: number, discounted: number): number {
    const act = Number(actual);
    const disc = Number(discounted);
    if (!act || !disc || isNaN(act) || isNaN(disc)) return 0;
    return Math.round(((act - disc) / act) * 100);
}

// Category styling tokens
const categoryColors: Record<string, { bg: string; text: string; glow: string }> = {
    Birthday: { bg: "bg-pink-500/15", text: "text-pink-600 dark:text-pink-400", glow: "shadow-pink-500/20" },
    Anniversary: { bg: "bg-rose-500/15", text: "text-rose-600 dark:text-rose-400", glow: "shadow-rose-500/20" },
    "Kids Party": { bg: "bg-amber-500/15", text: "text-amber-600 dark:text-amber-400", glow: "shadow-amber-500/20" },
    Engagement: { bg: "bg-violet-500/15", text: "text-violet-600 dark:text-violet-400", glow: "shadow-violet-500/20" },
    "Baby Shower": { bg: "bg-sky-500/15", text: "text-sky-600 dark:text-sky-400", glow: "shadow-sky-500/20" },
    Wedding: { bg: "bg-emerald-500/15", text: "text-emerald-600 dark:text-emerald-400", glow: "shadow-emerald-500/20" },
};

export default function ServiceCard({ service }: ServiceCardProps) {
    const discount = getDiscountPercent(service.priceActual, service.priceDiscounted);
    const categoryString = Array.isArray(service.category) ? service.category[0] : service.category;
    const formattedCategory = formatDisplaySlug(categoryString || "");
    const colors = categoryColors[formattedCategory] ?? {
        bg: "bg-pf-accent-soft",
        text: "text-pf-accent",
        glow: "shadow-pf-accent-glow",
    };
    const serviceSlug = getServiceUrlSlug(service);
    const displayLocation = service.location || "Kolkata & Suburbs";

    return (
        <Link
            href={`/services/${serviceSlug}`}
            prefetch={false}
            id={`service-card-${serviceSlug}`}
            className="group relative flex flex-col overflow-hidden rounded-[1.5rem] border border-pf-border bg-pf-surface
                       transition-all duration-300 ease-out
                       shadow-[var(--pf-card-shadow)] hover:-translate-y-1.5 hover:border-pf-border-hover hover:shadow-[var(--pf-card-shadow-hover)] active:scale-[0.99]"
        >
            {/* ── Image & Badges (CherishX Style) ─────────────── */}
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-pf-bg-alt">
                <SafeImage
                    src={service.imageUrl || (service.gallery && service.gallery[0]?.url) || ""}
                    alt={service.title || "Partyfly setup service"}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    loading="lazy"
                    fallbackTitle={service.title}
                    useBrandCardFallback={true}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-106"
                />

                {/* Subtle vignette gradient */}
                <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />

                {/* Top-left: Rating Pill (CherishX hallmark) */}
                <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
                    <svg className="h-3.5 w-3.5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span>{service.rating || "4.9"}</span>
                    <span className="text-[10px] text-white/75 font-normal">({service.reviewCount || "45+"})</span>
                </div>

                {/* Top-right: Discount Tag */}
                {discount > 0 && (
                    <div className="absolute top-3 right-3 rounded-full bg-linear-to-r from-emerald-500 to-teal-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-md shadow-emerald-500/25">
                        {discount}% OFF
                    </div>
                )}

                {/* Bottom-left on Image: Setup Mode Tag */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-md bg-black/45 backdrop-blur-sm px-2 py-0.5 font-medium text-white/90">
                        <svg className="h-3 w-3 text-pf-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
                        </svg>
                        At Venue / Home
                    </span>
                    {service.isFeatured && (
                        <span className="rounded-md bg-amber-500/90 backdrop-blur-sm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                            Trending
                        </span>
                    )}
                </div>
            </div>

            {/* ── Content ─────────────────────────────────────── */}
            <div className="flex flex-1 flex-col p-4 sm:p-5">
                {/* Category Pill */}
                {formattedCategory && (
                    <div className="mb-1.5">
                        <span className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${colors.bg} ${colors.text}`}>
                            {formattedCategory}
                        </span>
                    </div>
                )}

                {/* Title */}
                <h3 className="text-base font-bold leading-snug text-pf-text group-hover:text-pf-accent transition-colors line-clamp-2 sm:text-[17px]">
                    {service.title}
                </h3>

                {/* Description */}
                {service.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-pf-text-secondary sm:text-[13px]">
                        {service.description}
                    </p>
                )}

                {/* Location indicator */}
                <div className="mt-auto pt-3 flex items-center justify-between text-[11px] text-pf-text-muted">
                    <span className="flex items-center gap-1">
                        <svg className="h-3 w-3 text-emerald-500" fill="currentColor" viewBox="0 0 8 8">
                            <circle cx="4" cy="4" r="3" />
                        </svg>
                        {displayLocation}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[10px]">
                        ⚡ Express slot available
                    </span>
                </div>
            </div>

            {/* ── Footer / Pricing & CTA (CherishX Style) ──────── */}
            <div className="flex items-center justify-between border-t border-pf-border bg-pf-surface-hover/50 px-4 py-3 sm:px-5 sm:py-3.5">
                <div className="flex flex-col">
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-lg font-black text-pf-text sm:text-xl">
                            {formatPrice(service.priceDiscounted)}
                        </span>
                        {service.priceActual > service.priceDiscounted && (
                            <span className="text-xs text-pf-text-muted line-through font-medium">
                                {formatPrice(service.priceActual)}
                            </span>
                        )}
                    </div>
                    <span className="text-[10px] text-pf-text-secondary">All inclusive price</span>
                </div>

                <div className="flex items-center gap-1 rounded-full bg-linear-to-r from-pf-accent via-rose-500 to-pink-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-pf-accent-glow transition-all duration-300 group-hover:scale-105 group-hover:shadow-lg">
                    <span>Book Setup</span>
                    <svg className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                </div>
            </div>
        </Link>
    );
}
