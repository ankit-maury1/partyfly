import Link from "next/link";
import { getSiteConfig } from "@/lib/data-fetchers";

export default async function PolicyPage({
  title,
  field,
}: {
  title: string;
  field: "privacy" | "terms" | "cancellation";
}) {
  const config = await getSiteConfig();
  const content = config?.policies?.[field]?.trim();

  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-4xl px-4 py-12 sm:px-8 sm:py-16">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-pf-accent">
        PartyFly information
      </p>
      <h1 className="text-3xl font-black text-pf-text sm:text-5xl">{title}</h1>
      {content ? (
        <div className="mt-8 whitespace-pre-wrap rounded-3xl border border-pf-border bg-pf-surface p-6 text-sm leading-7 text-pf-text-secondary shadow-[var(--pf-card-shadow)] sm:p-10">
          {content}
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-pf-border bg-pf-surface p-6 text-sm leading-7 text-pf-text-secondary sm:p-10">
          <p>
            This policy has not been published yet. Please contact PartyFly before placing a booking if you need clarification about this topic.
          </p>
          <Link href="/contact" className="pf-btn pf-btn-primary mt-6">
            Contact PartyFly
          </Link>
        </div>
      )}
    </main>
  );
}
