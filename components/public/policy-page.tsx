import Link from "next/link";
import { getSiteConfig } from "@/lib/data-fetchers";

export default async function PolicyPage({
  title,
  field,
  fallbackContent,
  supplementalContent,
}: {
  title: string;
  field: "privacy" | "terms" | "cancellation" | "delivery";
  fallbackContent?: string;
  supplementalContent?: string;
}) {
  const config = await getSiteConfig();
  const content = config?.policies?.[field]?.trim() || fallbackContent?.trim();
  const legal = config?.legal;
  const grievanceEmail = legal?.grievanceEmail || config?.contact?.email;
  const grievancePhone = legal?.grievancePhone || config?.contact?.phone;
  const hasLegalDetails = Boolean(
    legal?.developerName ||
      legal?.operatorName ||
      legal?.businessAddress ||
      legal?.grievanceOfficerName ||
      grievanceEmail ||
      grievancePhone ||
      legal?.supportHours
  );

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
      {supplementalContent && (
        <div className="mt-6 whitespace-pre-wrap rounded-3xl border border-pf-border bg-pf-surface p-6 text-sm leading-7 text-pf-text-secondary shadow-[var(--pf-card-shadow)] sm:p-10">
          {supplementalContent}
        </div>
      )}
      {hasLegalDetails && (
        <section className="mt-6 rounded-3xl border border-pf-border bg-pf-surface p-6 text-sm leading-7 text-pf-text-secondary shadow-[var(--pf-card-shadow)] sm:p-10">
          <h2 className="text-lg font-bold text-pf-text">Business and grievance contact</h2>
          <dl className="mt-4 space-y-3">
            {legal?.developerName && (
              <div>
                <dt className="font-semibold text-pf-text">Google Play developer</dt>
                <dd>{legal.developerName}</dd>
              </div>
            )}
            {legal?.operatorName && (
              <div>
                <dt className="font-semibold text-pf-text">Operator</dt>
                <dd>{legal.operatorName}</dd>
              </div>
            )}
            {legal?.businessAddress && (
              <div>
                <dt className="font-semibold text-pf-text">Business address</dt>
                <dd className="whitespace-pre-line">{legal.businessAddress}</dd>
              </div>
            )}
            {legal?.grievanceOfficerName && (
              <div>
                <dt className="font-semibold text-pf-text">Grievance Officer</dt>
                <dd>{legal.grievanceOfficerName}</dd>
              </div>
            )}
            {grievanceEmail && (
              <div>
                <dt className="font-semibold text-pf-text">Email</dt>
                <dd>
                  <a className="text-pf-accent underline" href={`mailto:${grievanceEmail}`}>
                    {grievanceEmail}
                  </a>
                </dd>
              </div>
            )}
            {grievancePhone && (
              <div>
                <dt className="font-semibold text-pf-text">Phone</dt>
                <dd>{grievancePhone}</dd>
              </div>
            )}
            {legal?.supportHours && (
              <div>
                <dt className="font-semibold text-pf-text">Support hours</dt>
                <dd>{legal.supportHours}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </main>
  );
}
