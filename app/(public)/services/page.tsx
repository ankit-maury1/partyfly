import ServiceCard from "@/components/ui/service-card";
import ServicesClient from "./ServicesClient";
import {
    getCategoriesSlim,
    getKidsThemesSlim,
    getServicesCatalog,
} from "@/lib/data-fetchers";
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
        getServicesCatalog(),
        getCategoriesSlim(),
        themeQuery ? getKidsThemesSlim() : Promise.resolve([]),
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
    const recommendedServices = allServices.slice(0, 4);

    // Similar suggestions logic when filtering
    let similarSuggestions: any[] = [];
    if (isFiltering && filteredServices.length > 0) {
        const currentIds = new Set(filteredServices.map((s: any) => s._id));
        similarSuggestions = allServices
            .filter((s: any) => !currentIds.has(s._id))
            .slice(0, 4);
    }

    return (
        <div className="min-h-screen bg-pf-bg">
            {/* MINIMAL CATALOG HEADER */}
            <section className="border-b border-pf-border/70 bg-pf-bg-alt/40">
                <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 sm:py-4 lg:px-8">
                    {isFiltering && (
                        <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-2 text-xs text-pf-text-muted">
                            <Link href="/services" className="font-medium transition-colors hover:text-pf-accent">
                                Services
                            </Link>
                            <span aria-hidden="true">/</span>
                            <span className="font-semibold text-pf-text">
                                {themeLabel || categoryLabel}
                            </span>
                        </nav>
                    )}

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h1 className="text-xl font-bold tracking-tight text-pf-text sm:text-2xl">
                            {themeQuery
                                ? `${themeLabel} Themes`
                                : categoryQuery
                                    ? `${categoryLabel} Services`
                                    : "Services"}
                        </h1>

                        <div className="flex items-center gap-3 text-xs text-pf-text-muted">
                            <span className="tabular-nums">
                                {filteredServices.length} {filteredServices.length === 1 ? "setup" : "setups"}
                            </span>
                            {isFiltering && (
                                <Link
                                    href="/services"
                                    className="font-semibold text-pf-accent underline-offset-4 hover:underline"
                                >
                                    Clear filter
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* NO RESULTS fallback (URL filter yields nothing) */}
            {filteredServices.length === 0 && isFiltering ? (
                <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                    <div className="rounded-2xl border border-pf-border bg-pf-surface px-6 py-8 text-center shadow-[var(--pf-card-shadow)] sm:px-10">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-pf-accent">
                            Custom Setup Available
                        </p>
                        <h2 className="mt-1.5 text-xl font-bold text-pf-text sm:text-2xl">
                            No ready-made packages for {themeLabel || categoryLabel}
                        </h2>
                        <p className="mx-auto mt-2 max-w-xl text-sm text-pf-text-secondary">
                            Our decorators can design a custom setup around your venue, color palette, and budget.
                        </p>
                        <div className="mt-5 flex flex-wrap justify-center gap-3">
                            <Link
                                href="/services"
                                className="rounded-lg bg-pf-accent px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-pf-accent-hover"
                            >
                                Explore All Services
                            </Link>
                            <Link
                                href="/contact"
                                className="rounded-lg border border-pf-border bg-pf-bg px-5 py-2.5 text-xs font-semibold text-pf-text transition-colors hover:border-pf-border-hover"
                            >
                                Request Custom Quote
                            </Link>
                        </div>
                    </div>

                    {recommendedServices.length > 0 && (
                        <div className="mt-8">
                            <div className="mb-4 flex items-baseline justify-between border-b border-pf-border/60 pb-2">
                                <h3 className="text-base font-bold text-pf-text sm:text-lg">
                                    Popular PartyFly Setups
                                </h3>
                                <Link href="/services" className="text-xs font-semibold text-pf-accent hover:underline">
                                    View all
                                </Link>
                            </div>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                    categories={categories}
                />
            )}

            {/* SIMILAR SUGGESTIONS */}
            {similarSuggestions.length > 0 && (
                <section className="border-t border-pf-border/70 bg-pf-bg-alt/40 py-8 sm:py-10">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-4 flex items-baseline justify-between">
                            <h2 className="text-base font-bold tracking-tight text-pf-text sm:text-lg">
                                More Setups You May Like
                            </h2>
                            <Link href="/services" className="text-xs font-semibold text-pf-accent hover:underline">
                                Browse all services
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
