import Link from "next/link";
import { getSiteConfig } from "@/lib/data-fetchers";

export const metadata = {
  title: "About PartyFly | Kolkata Event Decorations",
  description:
    "Learn about PartyFly, a Kolkata event decoration service for birthdays, weddings and family celebrations.",
};

export default async function AboutPage() {
  const config = await getSiteConfig();

  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-4xl px-4 py-12 sm:px-8 sm:py-16">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-pf-accent">
        About PartyFly
      </p>
      <h1 className="text-3xl font-black text-pf-text sm:text-5xl">
        Celebrations, thoughtfully set up in Kolkata
      </h1>
      <div className="mt-8 space-y-5 rounded-3xl border border-pf-border bg-pf-surface p-6 text-sm leading-7 text-pf-text-secondary shadow-[var(--pf-card-shadow)] sm:p-10">
        <p>
          PartyFly helps families and event hosts plan decoration for birthdays,
          weddings, baby celebrations and other special occasions in Kolkata.
          Customers can explore services, send an event request and discuss a
          setup tailored to their venue and plans.
        </p>
        <p>
          Every request is reviewed by the team. A submitted form is not a
          confirmed booking; availability, final scope, price and event timing
          are confirmed directly before a booking is accepted.
        </p>
        {config?.legal?.operatorName && (
          <p>PartyFly is operated by {config.legal.operatorName}.</p>
        )}
        {config?.legal?.businessAddress && (
          <p className="whitespace-pre-line">{config.legal.businessAddress}</p>
        )}
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/services" className="pf-btn pf-btn-primary">Explore services</Link>
          <Link href="/contact" className="pf-btn border border-pf-border">Contact us</Link>
        </div>
      </div>
    </main>
  );
}
