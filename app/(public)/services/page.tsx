import ServiceCard from "@/components/ui/service-card";
import ServicesClient from "./ServicesClient";
import { getCategories, getKidsThemes, getServices } from "@/lib/data-fetchers";
import { formatDisplaySlug } from "@/lib/format";
import {
    getPublicKidsThemeName,
    getPublicKidsThemeSlug,
} from "@/lib/public-kids-theme-name";
import Link from "next/link";

// Revalidate every 5 minutes for services list
export const revalidate = 300;

export const metadata = {
    title: "Our Services | PartyFly",
    description:
        "Browse our premium event decoration services — birthdays, anniversaries, weddings, baby showers, and more in Kolkata.",
};

type Props = {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

type FilterRecord = {
    shortId?: string;
    slug?: string;
    name?: string;
    title?: string;
};

export default async function ServicesPage({ searchParams }: Props) {
    const params = await searchParams;
    const categoryQuery = typeof params.category === "string" ? params.category : undefined;
    const themeQuery = typeof params.theme === "string" ? params.theme : undefined;

    const [allServices, categories, kidsThemes] = await Promise.all([
        getServices(),
        getCategories(),
        getKidsThemes(),
    ]);

    // Create lookup maps for category & theme shortId <-> slug / name
    const categoryMap: Record<string, string[]> = {};
    categories.forEach((cat: any) => {
        const identifiers = [
            cat.shortId?.toLowerCase(),
            cat.slug?.toLowerCase(),
            cat.name?.toLowerCase(),
            formatDisplaySlug(cat.name || cat.slug).toLowerCase(),
        ].filter(Boolean);

        identifiers.forEach((id) => {
            if (id) categoryMap[id] = identifiers;
        });
    });

    const themeMap: Record<string, string[]> = {};
    kidsThemes.forEach((theme: any) => {
        const identifiers = [
            theme.shortId?.toLowerCase(),
            theme.slug?.toLowerCase(),
            theme.name?.toLowerCase(),
            formatDisplaySlug(theme.name || theme.slug).toLowerCase(),
        ].filter(Boolean);

        identifiers.forEach((id) => {
            if (id) themeMap[id] = identifiers;
        });
    });

    // Helper function to match a service field (array or string) against a filter query
    const matchFilter = (
        serviceValues: string[] | string | undefined,
        filterQuery: string | undefined,
        identifierMap: Record<string, string[]>,
        normalizeValue?: (value: string) => string
    ) => {
        if (!filterQuery) return true;
        if (!serviceValues) return false;

        const rawValues = Array.isArray(serviceValues) ? serviceValues : [serviceValues];
        const normalizedQuery = filterQuery.toLowerCase().trim();
        const canonicalQuery = normalizeValue
            ? normalizeValue(normalizedQuery)
            : normalizedQuery;

        // Extract shortId if query is composite (e.g., birthday-b2729d)
        const parts = normalizedQuery.split("-");
        const possibleShortId = parts.length > 1 && /^[a-f0-9]{6}$/i.test(parts[parts.length - 1])
            ? parts[parts.length - 1]
            : null;
        const textQuery = canonicalQuery.replace(/-?[a-f0-9]{6}$/i, "").replace(/-/g, " ").trim();

        // Known targets for this query
        const queryTargets = new Set<string>();
        queryTargets.add(normalizedQuery);
        queryTargets.add(normalizedQuery.replace(/-/g, " "));
        queryTargets.add(canonicalQuery);
        queryTargets.add(canonicalQuery.replace(/-/g, " "));
        if (possibleShortId) queryTargets.add(possibleShortId);
        if (textQuery) queryTargets.add(textQuery);

        // Include any mapped identifiers
        queryTargets.forEach((target) => {
            if (identifierMap[target]) {
                identifierMap[target].forEach((id) => queryTargets.add(id));
            }
        });

        return rawValues.some((val) => {
            if (!val) return false;
            const normVal = val.toLowerCase().trim();
            const canonicalVal = normalizeValue ? normalizeValue(normVal) : normVal;
            const formattedVal = formatDisplaySlug(canonicalVal).toLowerCase();

            if (
                queryTargets.has(normVal) ||
                queryTargets.has(canonicalVal) ||
                queryTargets.has(formattedVal)
            ) return true;
            if (identifierMap[normVal]) {
                return identifierMap[normVal].some((id) => queryTargets.has(id));
            }

            if (textQuery && (normVal.includes(textQuery) || textQuery.includes(normVal))) {
                return true;
            }

            return false;
        });
    };

    // Filter services
    const filteredServices = allServices.filter((service: any) => {
        if (!service.isActive) return false;

        const matchesCat = matchFilter(service.category, categoryQuery, categoryMap);
        const matchesTheme = matchFilter(
            service.theme,
            themeQuery,
            themeMap,
            getPublicKidsThemeSlug
        );

        return matchesCat && matchesTheme;
    });

    const isFiltering = !!(categoryQuery || themeQuery);
    const featuredServices = filteredServices.filter((s: any) => s.isFeatured);
    const otherServices = filteredServices.filter((s: any) => !s.isFeatured);
    const filterLabel = (query: string | undefined, records: FilterRecord[]) => {
        if (!query) return "";
        const normalizedQuery = query.toLowerCase().trim();
        const withoutShortId = normalizedQuery.replace(/-[a-f0-9]{6}$/i, "");
        const match = records.find((record) => {
            const identifiers = [
                record.shortId,
                record.slug,
                record.name,
                record.title,
                formatDisplaySlug(record.name || record.title || record.slug || ""),
            ]
                .filter(Boolean)
                .map((value) => String(value).toLowerCase().trim());

            return identifiers.includes(normalizedQuery) || identifiers.includes(withoutShortId);
        });

        return match?.name || match?.title || formatDisplaySlug(query);
    };

    const rawThemeLabel = filterLabel(themeQuery, kidsThemes);
    const themeLabel = themeQuery
        ? getPublicKidsThemeName(rawThemeLabel, themeQuery)
        : "";
    const categoryLabel = filterLabel(categoryQuery, categories);
    const recommendedServices = allServices.filter((service) => service.isActive).slice(0, 3);

    // Similar suggestions logic when filtering
    let similarSuggestions: any[] = [];
    if (isFiltering && filteredServices.length > 0) {
        const currentIds = new Set(filteredServices.map((s: any) => s._id));
        similarSuggestions = allServices
            .filter((s: any) => s.isActive && !currentIds.has(s._id))
            .slice(0, 3);
    }

    return (
        <div className="min-h-screen bg-(--pf-bg)">
            {/* PAGE HEADER */}
            <section className="relative overflow-hidden px-5 pb-8 pt-10 sm:px-8 sm:pb-12 sm:pt-14 lg:px-12">
                <div className="pointer-events-none absolute inset-0 opacity-20" style={{ background: "radial-gradient(ellipse at 50% 0%, var(--pf-accent-soft), transparent 62%)" }} />
                <div className="relative mx-auto max-w-7xl text-center">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.3em] text-pf-accent">
                        The PartyFly collection
                    </p>
                    <h1
                        className="text-3xl font-extrabold text-(--pf-text) leading-tight
                                   sm:text-4xl md:text-5xl lg:text-6xl"
                    >
                        {themeQuery ? (
                            <>
                                <span>{themeLabel}</span>{" "}
                                <span
                                    className="bg-linear-to-r from-fuchsia-500 via-pink-500 to-orange-400
                                               bg-clip-text text-transparent"
                                >
                                    Themes
                                </span>
                            </>
                        ) : categoryQuery ? (
                            <>
                                <span>{categoryLabel}</span>{" "}
                                <span
                                    className="bg-linear-to-r from-fuchsia-500 via-pink-500 to-orange-400
                                               bg-clip-text text-transparent"
                                >
                                    Services
                                </span>
                            </>
                        ) : (
                            <>
                                Our{" "}
                                <span
                                    className="bg-linear-to-r from-fuchsia-500 via-pink-500 to-orange-400
                                               bg-clip-text text-transparent"
                                >
                                    Services
                                </span>
                            </>
                        )}
                    </h1>
                    <p
                        className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-pf-text-secondary
                                   sm:mt-3 sm:max-w-2xl sm:text-base"
                    >
                        {themeQuery
                            ? `Explore decoration services inspired by our ${themeLabel} theme.`
                            : categoryQuery
                                ? `Explore our curated ${categoryLabel} decoration services.`
                                : "Premium decoration experiences for birthdays, weddings, anniversaries, and every milestone."}
                    </p>
                </div>
            </section>

            {/* NO RESULTS fallback (URL filter yields nothing) */}
            {filteredServices.length === 0 && isFiltering ? (
                <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
                    <div className="mx-auto max-w-5xl">
                        <div className="relative overflow-hidden rounded-[2rem] border border-(--pf-border) bg-(--pf-surface) px-6 py-10 text-center shadow-[var(--pf-card-shadow)] sm:px-12 sm:py-14">
                            <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-pf-accent-soft blur-3xl" />
                            <div className="relative">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-fuchsia-500/15 to-orange-400/20">
                                    <span className="h-5 w-5 rounded-full border-2 border-fuchsia-500/60" aria-hidden="true" />
                                </div>
                                <p className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-pf-accent">
                                    Let&apos;s create something special
                                </p>
                                <h2 className="mt-2 text-2xl font-black text-(--pf-text) sm:text-3xl">
                                    No services found for {themeLabel || categoryLabel}
                                </h2>
                                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-pf-text-secondary sm:text-base">
                                    We don&apos;t have a ready-made package for this selection yet, but our decorators can build a custom setup around your idea.
                                </p>
                                <div className="mt-7 flex flex-wrap justify-center gap-3">
                                    <Link href="/services" className="pf-btn pf-btn-primary rounded-full px-6 py-3 text-sm">
                                        Explore all services
                                    </Link>
                                    <Link href="/contact" className="inline-flex items-center rounded-full border border-(--pf-border) bg-(--pf-bg) px-6 py-3 text-sm font-bold text-(--pf-text) transition-colors hover:border-pf-accent">
                                        Talk to our team
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                    {recommendedServices.length > 0 && (
                        <div className="mx-auto mt-10 max-w-7xl">
                            <div className="mb-5 text-center">
                                <p className="text-xs font-bold uppercase tracking-[0.2em] text-pf-accent">You may also like</p>
                                <h3 className="mt-1 text-xl font-black text-(--pf-text)">Popular PartyFly services</h3>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {recommendedServices.map((service) => (
                                    <ServiceCard key={service._id} service={service} />
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            ) : (
                <ServicesClient
                    featuredServices={featuredServices}
                    otherServices={otherServices}
                    isFiltering={isFiltering}
                    filteredServices={filteredServices}
                />
            )}

            {/* SIMILAR SUGGESTIONS */}
            {similarSuggestions.length > 0 && (
                <section className="px-5 pt-10 pb-20 sm:px-8 sm:pt-14 sm:pb-24 lg:px-12 bg-pf-bg-alt/50 mt-8 rounded-t-[3rem]">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-6 flex items-center gap-3 sm:mb-8">
                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-fuchsia-500/15">
                                <svg className="h-3.5 w-3.5 text-fuchsia-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            </span>
                            <h2 className="text-base font-bold text-(--pf-text) sm:text-lg">
                                Suggestions Similar To That
                            </h2>
                        </div>

                        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                            {similarSuggestions.map((service: any) => (
                                <ServiceCard key={service._id} service={service} />
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}
