"use client";

import Link from "next/link";
import SafeImage from "./safe-image";
import { useUX } from "./ux-provider";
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
    if (!act || !disc || isNaN(act) || isNaN(disc) || act <= disc) return 0;
    return Math.round(((act - disc) / act) * 100);
}

export default function ServiceCard({ service }: ServiceCardProps) {
    const { isSaved, toggleWishlist } = useUX();
    const discount = getDiscountPercent(service.priceActual, service.priceDiscounted);
    const categoryString = Array.isArray(service.category) ? service.category[0] : service.category;
    const formattedCategory = formatDisplaySlug(categoryString || "");
    const serviceSlug = getServiceUrlSlug(service);
    const serviceId = service._id || serviceSlug;
    const primaryImage = service.imageUrl || (service.gallery && service.gallery[0]?.url) || "";
    const saved = isSaved(serviceId);

    const displayRating = typeof service.rating === "number" && service.rating > 0
        ? service.rating.toFixed(1)
        : "4.8";
    const metaLabel = formattedCategory || service.features?.[0] || "2-hr setup";

    const handleWishlistClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist({
            id: serviceId,
            slug: serviceSlug,
            title: service.title,
            priceActual: service.priceActual,
            priceDiscounted: service.priceDiscounted,
            imageUrl: primaryImage,
        });
    };

    return (
        <Link
            href={`/services/${serviceSlug}`}
            prefetch={false}
            id={`service-card-${serviceSlug}`}
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)]
                       transition-all duration-200 ease-out
                       shadow-[var(--pf-card-shadow)] hover:-translate-y-0.5 hover:border-[var(--pf-border-hover)] hover:shadow-[var(--pf-card-shadow-hover)]
                       focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pf-accent active:scale-[0.98]"
        >
            {/* 4:3 Rounded Inset Thumbnail */}
            <div className="relative aspect-[4/3] m-1.5 mb-0 overflow-hidden rounded-xl bg-[var(--pf-bg-alt)]">
                <SafeImage
                    src={primaryImage}
                    alt={service.title || "Partyfly setup service"}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    loading="lazy"
                    fallbackTitle={service.title}
                    useBrandCardFallback={true}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />

                {/* Smart Badge: % OFF only when >= 10%, else Best Seller / Premium */}
                {discount >= 10 ? (
                    <span className="absolute top-2 left-2 rounded-full bg-gray-900/80 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white backdrop-blur-sm">
                        {discount}% OFF
                    </span>
                ) : (service.priceDiscounted ?? 0) >= 20000 ? (
                    <span className="absolute top-2 left-2 rounded-full bg-gradient-to-r from-amber-500 to-yellow-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-sm">
                        Premium
                    </span>
                ) : service.isFeatured ? (
                    <span className="absolute top-2 left-2 rounded-full bg-gray-900/85 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white backdrop-blur-sm">
                        Best Seller
                    </span>
                ) : null}

                {/* Frosted Wishlist Heart Button */}
                <button
                    type="button"
                    onClick={handleWishlistClick}
                    aria-label={saved ? `Remove ${service.title} from wishlist` : `Save ${service.title} to wishlist`}
                    aria-pressed={saved}
                    className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 backdrop-blur-md shadow-sm transition active:scale-90 hover:bg-white"
                >
                    <svg
                        className={`h-4 w-4 transition-colors ${saved ? "text-[var(--pf-accent)] fill-[var(--pf-accent)]" : "text-gray-700"}`}
                        viewBox="0 0 24 24"
                        fill={saved ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                        />
                    </svg>
                </button>
            </div>

            {/* Clean Card Body */}
            <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3">
                <div>
                    <h3 className="line-clamp-2 text-[13.5px] font-semibold leading-[1.3] text-[var(--pf-text)] transition-colors group-hover:text-[var(--pf-accent)] sm:text-sm mb-1">
                        {service.title}
                    </h3>
                    <p className="line-clamp-1 text-[11px] text-[var(--pf-text-secondary)] mb-2">
                        <span className="font-semibold text-amber-500">★ {displayRating}</span> • {metaLabel}
                    </p>
                </div>

                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                    <span className="text-[16px] font-bold tracking-tight tabular-nums text-[var(--pf-text)]">
                        {formatPrice(service.priceDiscounted)}
                    </span>
                    {service.priceActual > service.priceDiscounted && (
                        <span className="text-[12px] text-[var(--pf-text-muted)] line-through tabular-nums">
                            {formatPrice(service.priceActual)}
                        </span>
                    )}
                </div>
            </div>
        </Link>
    );
}
