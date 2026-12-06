import Link from "next/link";
import SafeImage from "./safe-image";
import { MdArrowForward } from "react-icons/md";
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

export default function ServiceCard({ service }: ServiceCardProps) {
    const discount = getDiscountPercent(service.priceActual, service.priceDiscounted);
    const categoryString = Array.isArray(service.category) ? service.category[0] : service.category;
    const formattedCategory = formatDisplaySlug(categoryString || "");
    const serviceSlug = getServiceUrlSlug(service);

    return (
        <Link
            href={`/services/${serviceSlug}`}
            prefetch={false}
            id={`service-card-${serviceSlug}`}
            className="group relative flex flex-col overflow-hidden rounded-xl border border-pf-border bg-pf-surface
                       transition-all duration-200 ease-out
                       shadow-[var(--pf-card-shadow)] hover:-translate-y-0.5 hover:border-pf-border-hover hover:shadow-[var(--pf-card-shadow-hover)]
                       focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pf-accent active:scale-[0.99]"
        >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-pf-bg-alt">
                <SafeImage
                    src={service.imageUrl || (service.gallery && service.gallery[0]?.url) || ""}
                    alt={service.title || "Partyfly setup service"}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    loading="lazy"
                    fallbackTitle={service.title}
                    useBrandCardFallback={true}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-104"
                />

                {discount > 0 && (
                    <div className="absolute right-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-sm tabular-nums sm:text-[10px]">
                        {discount}% OFF
                    </div>
                )}
                {formattedCategory && (
                    <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-md bg-black/60 px-2 py-1 text-[9px] font-semibold text-white backdrop-blur-sm">
                        {formattedCategory}
                    </span>
                )}
            </div>

            <div className="flex flex-1 flex-col justify-center px-2.5 py-2 sm:px-3 sm:py-2.5">
                <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-pf-text transition-colors group-hover:text-pf-accent sm:text-sm">
                    {service.title}
                </h3>
            </div>

            <div className="px-2.5 pb-2.5 sm:px-3 sm:pb-3">
                <div className="flex items-center justify-between gap-1.5 rounded-lg bg-pf-accent px-2.5 py-2 text-white transition-colors group-hover:bg-pf-accent-hover sm:px-3">
                    <div className="flex min-w-0 flex-col leading-tight">
                        <span className="truncate text-sm font-bold tabular-nums sm:text-base">
                            {formatPrice(service.priceDiscounted)}
                        </span>
                        {service.priceActual > service.priceDiscounted && (
                            <span className="truncate text-[9px] text-white/75 line-through tabular-nums sm:text-[10px]">
                                {formatPrice(service.priceActual)}
                            </span>
                        )}
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold sm:text-xs">
                        View <MdArrowForward className="ml-0.5 inline h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                </div>
            </div>
        </Link>
    );
}
