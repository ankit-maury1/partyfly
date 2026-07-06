import Service from "@/models/Service";
import dbConnect from "@/lib/mongodb";
import ServiceCard from "@/components/ui/service-card";
import Link from "next/link";

export const metadata = {
    title: "Our Services",
    description:
        "Browse our premium event decoration services — birthdays, anniversaries, weddings, baby showers, and more in Kolkata.",
    openGraph: {
        title: "Our Services | PartyFly",
        description:
            "Browse premium event decoration services in Kolkata — birthdays, anniversaries, weddings, baby showers & more.",
        url: "https://partyfly.in/services",
    },
    alternates: {
        canonical: "https://partyfly.in/services",
    },
};

type Props = {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ServicesPage({ searchParams }: Props) {
    const params = await searchParams;
    const categoryQuery = typeof params.category === "string" ? params.category : undefined;
    const themeQuery = typeof params.theme === "string" ? params.theme : undefined;

    await dbConnect();

    // 1. Build main query
    const query: any = { isActive: true };
    
    if (categoryQuery) {
        const parts = categoryQuery.split("-");
        const possibleShortId = parts.length > 1 ? parts[parts.length - 1] : null;
        const legacyRegex = new RegExp(`^${categoryQuery.replace(/-/g, " ")}$`, "i");
        query.category = possibleShortId 
            ? { $in: [possibleShortId, categoryQuery, legacyRegex] }
            : { $in: [categoryQuery, legacyRegex] };
    }
    
    if (themeQuery) {
        const parts = themeQuery.split("-");
        const possibleShortId = parts.length > 1 ? parts[parts.length - 1] : null;
        const legacyRegex = new RegExp(`^${themeQuery.replace(/-/g, " ")}$`, "i");
        query.theme = possibleShortId
            ? { $in: [possibleShortId, themeQuery, legacyRegex] }
            : { $in: [themeQuery, legacyRegex] };
    }

    // 2. Fetch main results
    // We lean into mongoose's lean() for plain JS objects
    const mainResults = await Service.find(query).sort({ isFeatured: -1, createdAt: -1 }).lean();
    
    // Convert ObjectIds to strings to avoid passing complex objects to Client Components
    const serializedResults = JSON.parse(JSON.stringify(mainResults));


    // If there is no specific filtering, we separate into featured vs others
    const isFiltering = !!(categoryQuery || themeQuery);
    let featuredServices = [];
    let otherServices = [];

    if (isFiltering) {
        otherServices = serializedResults; // show all under one list
    } else {
        featuredServices = serializedResults.filter((s: any) => s.isFeatured);
        otherServices = serializedResults.filter((s: any) => !s.isFeatured);
    }

    // 3. Similar Suggestions (if filtering by theme)
    let similarSuggestions: any[] = [];
    if (themeQuery && categoryQuery) {
        const excludeIds = mainResults.map(r => r._id);
        let suggestionsQueryCategory: any = { $in: [categoryQuery, new RegExp(`^${categoryQuery.replace(/-/g, " ")}$`, "i")] };
        const parts = categoryQuery.split("-");
        if (parts.length > 1) {
            suggestionsQueryCategory.$in.push(parts[parts.length - 1]);
        }

        const suggestionsQuery = {
            isActive: true,
            _id: { $nin: excludeIds },
            category: suggestionsQueryCategory
        };
        const suggestions = await Service.find(suggestionsQuery).limit(3).lean();
        similarSuggestions = JSON.parse(JSON.stringify(suggestions));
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

            {/* RESULTS (Filtered or All) */}
            {otherServices.length > 0 ? (
                <section className="px-5 pt-6 pb-4 sm:px-8 sm:pt-8 lg:px-12">
                    <div className="mx-auto max-w-7xl">
                        {isFiltering && (
                            <div className="mb-6 flex items-center gap-3 sm:mb-8">
                                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/15">
                                    <svg className="h-3.5 w-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                </span>
                                <h2 className="text-base font-bold text-(--pf-text) sm:text-lg">
                                    Matching Services ({otherServices.length})
                                </h2>
                            </div>
                        )}
                        <div
                            className="grid gap-5 grid-cols-1
                                       sm:grid-cols-2 lg:grid-cols-3
                                       sm:gap-6"
                        >
                            {otherServices.map((service: any) => (
                                <ServiceCard key={service._id} service={service} />
                            ))}
                        </div>
                    </div>
                </section>
            ) : (
                <section className="px-5 py-20 text-center">
                    <div className="mx-auto max-w-lg">
                        <h2 className="text-xl font-bold mb-2">No services found</h2>
                        <p className="text-sm text-pf-text-secondary mb-6">
                            We couldn't find any exact matches for your search. Feel free to browse our other categories!
                        </p>
                        <Link href="/services" className="inline-block bg-pf-accent text-white px-6 py-2 rounded-full text-sm font-semibold hover:bg-opacity-90">
                            View All Services
                        </Link>
                    </div>
                </section>
            )}

            {/* FEATURED SERVICES (Only if not filtering) */}
            {!isFiltering && featuredServices.length > 0 && (
                <section className="px-5 pt-6 pb-4 sm:px-8 sm:pt-8 lg:px-12">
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

                        <div
                            className="grid gap-5 grid-cols-1
                                       sm:grid-cols-2 lg:grid-cols-3
                                       sm:gap-6"
                        >
                            {featuredServices.map((service: any) => (
                                <ServiceCard key={service._id} service={service} />
                            ))}
                        </div>
                    </div>
                </section>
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

                        <div
                            className="grid gap-5 grid-cols-1
                                       sm:grid-cols-2 lg:grid-cols-3
                                       sm:gap-6"
                        >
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
