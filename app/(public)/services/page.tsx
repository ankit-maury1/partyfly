import ServiceCard from "@/components/ui/service-card";
import { getCategories, getKidsThemes, getServices } from "@/lib/data-fetchers";
import { formatDisplaySlug } from "@/lib/format";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
    title: "Our Services | PartyFly",
    description:
        "Browse our premium event decoration services — birthdays, anniversaries, weddings, baby showers, and more in Kolkata.",
};

type Props = {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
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
        identifierMap: Record<string, string[]>
    ) => {
        if (!filterQuery) return true;
        if (!serviceValues) return false;

        const rawValues = Array.isArray(serviceValues) ? serviceValues : [serviceValues];
        const normalizedQuery = filterQuery.toLowerCase().trim();

        // Extract shortId if query is composite (e.g., birthday-b2729d)
        const parts = normalizedQuery.split("-");
        const possibleShortId = parts.length > 1 && /^[a-f0-9]{6}$/i.test(parts[parts.length - 1])
            ? parts[parts.length - 1]
            : null;
        const textQuery = normalizedQuery.replace(/-?[a-f0-9]{6}$/i, "").replace(/-/g, " ").trim();

        // Known targets for this query
        const queryTargets = new Set<string>();
        queryTargets.add(normalizedQuery);
        queryTargets.add(normalizedQuery.replace(/-/g, " "));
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
            const formattedVal = formatDisplaySlug(normVal).toLowerCase();

            if (queryTargets.has(normVal) || queryTargets.has(formattedVal)) return true;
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
        const matchesTheme = matchFilter(service.theme, themeQuery, themeMap);

        return matchesCat && matchesTheme;
    });

    const isFiltering = !!(categoryQuery || themeQuery);
    const featuredServices = filteredServices.filter((s: any) => s.isFeatured);
    const otherServices = filteredServices.filter((s: any) => !s.isFeatured);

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
            <section className="px-5 pt-12 pb-4 sm:px-8 sm:pt-20 sm:pb-8 lg:px-12">
                <div className="mx-auto max-w-7xl text-center">
                    <p
                        className="text-[11px] font-semibold uppercase tracking-[0.3em]
                                   text-fuchsia-400/70 mb-3
                                   sm:text-xs sm:tracking-[0.25em] sm:mb-4"
                    >
                        {isFiltering ? "Tailored For You" : "What We Offer"}
                    </p>
                    <h1
                        className="text-3xl font-extrabold text-(--pf-text) leading-tight
                                   sm:text-4xl md:text-5xl lg:text-6xl"
                    >
                        {themeQuery ? (
                            <>
                                <span className="capitalize">{themeQuery.replace(/-/g, ' ')}</span>{" "}
                                <span
                                    className="bg-linear-to-r from-fuchsia-500 via-pink-500 to-orange-400
                                               bg-clip-text text-transparent"
                                >
                                    Themes
                                </span>
                            </>
                        ) : categoryQuery ? (
                            <>
                                <span className="capitalize">{categoryQuery.replace(/-/g, ' ')}</span>{" "}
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
                        className="mt-3 max-w-xl mx-auto text-sm text-pf-text-secondaryrelaxed
                                   sm:mt-5 sm:max-w-2xl sm:text-base"
                    >
                        {themeQuery
                            ? `Explore our stunning ${themeQuery.replace(/-/g, ' ')} themed decorations to make your celebration unforgettable.`
                            : "From intimate celebrations to grand events — we craft stunning decor experiences that turn every moment into a memory."}
                    </p>
                </div>
            </section>

            {/* RESULTS OR NO RESULTS */}
            {filteredServices.length === 0 ? (
                <section className="px-5 py-20 text-center">
                    <div className="mx-auto max-w-lg">
                        <h2 className="text-xl font-bold mb-2 text-(--pf-text)">No services found</h2>
                        <p className="text-sm text-pf-text-secondary mb-6">
                            We couldn't find any exact matches for your search. Feel free to browse our other categories!
                        </p>
                        <Link href="/services" className="inline-block rounded-full bg-linear-to-r from-fuchsia-500 to-pink-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105">
                            View All Services
                        </Link>
                    </div>
                </section>
            ) : isFiltering ? (
                /* FILTERED RESULTS */
                <section className="px-5 pt-6 pb-12 sm:px-8 sm:pt-8 lg:px-12">
                    <div className="mx-auto max-w-7xl">
                        {/* <div className="mb-6 flex items-center gap-3 sm:mb-8">
                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/15">
                                <svg className="h-3.5 w-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </span>
                            <h2 className="text-base font-bold text-(--pf-text) sm:text-lg">
                                Matching Services ({filteredServices.length})
                            </h2>
                        </div> */}
                        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                            {filteredServices.map((service: any) => (
                                <ServiceCard key={service._id} service={service} />
                            ))}
                        </div>
                    </div>
                </section>
            ) : (
                /* ALL SERVICES (FEATURED + OTHER) */
                <div className="space-y-12 pb-16">
                    {featuredServices.length > 0 && (
                        <section className="px-5 pt-6 sm:px-8 lg:px-12">
                            <div className="mx-auto max-w-7xl">
                                <div className="mb-6 flex items-center gap-3 sm:mb-8">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/15">
                                        <svg className="h-3.5 w-3.5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                        </svg>
                                    </span>
                                    <h2 className="text-base font-bold text-(--pf-text) sm:text-lg">
                                        Featured Services
                                    </h2>
                                </div>

                                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                                    {featuredServices.map((service: any) => (
                                        <ServiceCard key={service._id} service={service} />
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}

                    {filteredServices.length > 0 && (
                        <section className="px-5 pt-6 sm:px-8 lg:px-12">
                            <div className="mx-auto max-w-7xl">
                                <div className="mb-6 flex items-center gap-3 sm:mb-8">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-fuchsia-500/15">
                                        <svg className="h-3.5 w-3.5 text-fuchsia-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                                        </svg>
                                    </span>
                                    <h2 className="text-base font-bold text-(--pf-text) sm:text-lg">
                                        All Services
                                    </h2>
                                </div>

                                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                                    {filteredServices.map((service: any) => (
                                        <ServiceCard key={service._id} service={service} />
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}
                </div>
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
