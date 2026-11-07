import Link from "next/link";
import Image from "next/image";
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

// Rotating accent colours per category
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
        bg: "bg-fuchsia-500/15",
        text: "text-fuchsia-600 dark:text-fuchsia-400",
        glow: "shadow-fuchsia-500/20",
    };
    const serviceSlug = getServiceUrlSlug(service);

    return (
        <Link
            href={`/services/${serviceSlug}`}
            prefetch={false}
            id={`service-card-${serviceSlug}`}
            className="glass-card cv-auto transform-gpu group relative flex flex-col overflow-hidden rounded-[1.5rem] border border-pf-border bg-pf-surface
                       transition-all duration-300 ease-out
                       shadow-[var(--pf-card-shadow)] hover:-translate-y-1 hover:border-pf-border-hover hover:shadow-[var(--pf-card-shadow-hover)] active:scale-[0.98]"
        >
            {/* ── Image ──────────────────────────────────────── */}
            <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10]">
                <Image
                    src={service.imageUrl || (service.gallery && service.gallery[0]?.url) || ""}
                    alt={service.title || "Partyfly service"}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 ease-out
                               group-hover:scale-105"
                />

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-transparent" />

                {/* Featured badge */}
                {service.isFeatured && (
                    <span
                        className="absolute top-2.5 left-2.5 flex items-center gap-1
                                   rounded-full bg-linear-to-r from-amber-500 to-orange-500
                                   px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white
                                   shadow-lg shadow-amber-500/30"
                    >
                        <svg className="h-2 w-2" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        Featured
                    </span>
                )}

                {/* Discount tag */}
                {discount > 0 && (
                    <span
                        className="absolute top-2.5 right-2.5 rounded-full
                                   bg-emerald-500 px-2 py-0.5 text-[9px]
                                   font-bold text-white shadow-lg shadow-emerald-500/30"
                    >
                        {discount}% OFF
                    </span>
                )}
            </div>

            {/* ── Content ─────────────────────────────────────── */}
            <div className="flex flex-1 flex-col gap-2 p-4 sm:gap-2.5 sm:p-5">
                {/* Title */}
                <h3
                    className="text-base font-bold leading-snug text-pf-text
                               transition-colors duration-300
                               sm:text-lg"
                >
                    {service.title}
                </h3>

                {/* Description */}
                <p className="line-clamp-2 text-xs leading-snug text-pf-text-secondary sm:text-[13px]">
                    {service.description}
                </p>

                {/* Features (first 3) */}
                {/* {service.features && service.features.length > 0 && (
                    <ul className="flex flex-wrap gap-1">
                        {service.features.slice(0, 3).map((f: any) => (
                            <li
                                key={f}
                                className="rounded-md bg-pf-surface-hover px-1.5 py-0.5
                                           text-[9px] text-pf-text-muted sm:text-[10px]"
                            >
                                {f}
                            </li>
                        ))}
                        {service.features.length > 3 && (
                            <li
                                className="rounded-md bg-pf-surface-hover px-1.5 py-0.5
                                           text-[9px] text-pf-text-muted sm:text-[10px]"
                            >
                                +{service.features.length - 3} more
                            </li>
                        )}
                    </ul>
                )} */}

                {/* Meta row: location */}
                <div className="mt-auto flex items-center gap-2 pt-1 text-[10px] text-pf-text-muted sm:text-[11px]">
                    <span className="flex items-center gap-1">
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {service.location}
                    </span>
                </div>
            </div>

            {/* ── Footer / Price ──────────────────────────────── */}
            <div
                className="flex items-center justify-between border-t border-pf-border
                           bg-pf-surface-hover px-4 py-3 sm:px-5 sm:py-3.5"
            >
                <div className="flex items-baseline gap-1.5">
                    <span className="text-base font-extrabold text-pf-text sm:text-lg">
                        {formatPrice(service.priceDiscounted)}
                    </span>
                    <span className="text-[10px] text-pf-text-muted line-through sm:text-xs">
                        {formatPrice(service.priceActual)}
                    </span>
                </div>

                <span
                    className={`inline-flex items-center gap-1 rounded-full
                                bg-linear-to-r from-fuchsia-600 to-pink-600
                                px-2.5 py-1 text-[9px] font-semibold text-white
                                shadow-lg ${colors.glow}
                                transition-all duration-300
                                group-hover:shadow-xl group-hover:brightness-110
                                sm:px-3 sm:py-1.5 sm:text-[11px]`}
                >
                    View
                    <svg className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5 sm:h-3.5 sm:w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                </span>
            </div>
        </Link>
    );
}
