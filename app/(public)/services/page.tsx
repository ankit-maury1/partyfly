import { services } from "@/data/services";
import ServiceCard from "@/components/ui/service-card";

export const metadata = {
    title: "Our Services | PartyFly",
    description:
        "Browse our premium event decoration services — birthdays, anniversaries, weddings, baby showers, and more in Jamshedpur.",
};

export default function ServicesPage() {
    const activeServices = services.filter((s) => s.isActive);
    const featuredServices = activeServices.filter((s) => s.isFeatured);
    const otherServices = activeServices.filter((s) => !s.isFeatured);

    return (
        <div className="min-h-screen bg-[var(--pf-bg)]">
            {/* ══════════════════════════════════════════════════
                PAGE HEADER
               ══════════════════════════════════════════════════ */}
            <section className="px-5 pt-12 pb-4 sm:px-8 sm:pt-20 sm:pb-8 lg:px-12">
                <div className="mx-auto max-w-7xl text-center">
                    <p
                        className="text-[11px] font-semibold uppercase tracking-[0.3em]
                                   text-fuchsia-400/70 mb-3
                                   sm:text-xs sm:tracking-[0.25em] sm:mb-4"
                    >
                        What We Offer
                    </p>
                    <h1
                        className="text-3xl font-extrabold text-[var(--pf-text)] leading-tight
                                   sm:text-4xl md:text-5xl lg:text-6xl"
                    >
                        Our{" "}
                        <span
                            className="bg-gradient-to-r from-fuchsia-500 via-pink-500 to-orange-400
                                       bg-clip-text text-transparent"
                        >
                            Services
                        </span>
                    </h1>
                    <p
                        className="mt-3 max-w-xl mx-auto text-sm text-[var(--pf-text-secondary)] leading-relaxed
                                   sm:mt-5 sm:max-w-2xl sm:text-base"
                    >
                        From intimate celebrations to grand events — we craft stunning
                        decor experiences that turn every moment into a memory.
                    </p>
                </div>
            </section>

            {/* ══════════════════════════════════════════════════
                FEATURED SERVICES
               ══════════════════════════════════════════════════ */}
            {featuredServices.length > 0 && (
                <section className="px-5 pt-6 pb-4 sm:px-8 sm:pt-8 lg:px-12">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-6 flex items-center gap-3 sm:mb-8">
                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/15">
                                <svg className="h-3.5 w-3.5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                </svg>
                            </span>
                            <h2 className="text-base font-bold text-[var(--pf-text)] sm:text-lg">
                                Featured Services
                            </h2>
                        </div>

                        <div
                            className="grid gap-5 grid-cols-1
                                       sm:grid-cols-2 lg:grid-cols-3
                                       sm:gap-6"
                        >
                            {featuredServices.map((service) => (
                                <ServiceCard key={service._id} service={service} />
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ══════════════════════════════════════════════════
                ALL OTHER SERVICES
               ══════════════════════════════════════════════════ */}
            {otherServices.length > 0 && (
                <section className="px-5 pt-10 pb-20 sm:px-8 sm:pt-14 sm:pb-24 lg:px-12">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-6 flex items-center gap-3 sm:mb-8">
                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-fuchsia-500/15">
                                <svg className="h-3.5 w-3.5 text-fuchsia-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                </svg>
                            </span>
                            <h2 className="text-base font-bold text-[var(--pf-text)] sm:text-lg">
                                More Services
                            </h2>
                        </div>

                        <div
                            className="grid gap-5 grid-cols-1
                                       sm:grid-cols-2 lg:grid-cols-3
                                       sm:gap-6"
                        >
                            {otherServices.map((service) => (
                                <ServiceCard key={service._id} service={service} />
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}
