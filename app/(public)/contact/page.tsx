import { getCategories, getSiteConfig } from "@/lib/data-fetchers";
import { formatWhatsAppNumber } from "@/lib/phone";
import ContactForm from "./ContactForm";

// Revalidate every 5 minutes for contact form data (categories, site config)
export const revalidate = 300;

export const metadata = {
  title: "Contact Us | PartyFly",
  description: "Plan your dream celebration in Kolkata. Contact PartyFly for custom birthday, anniversary, and wedding decorations.",
};

export default async function ContactPage() {
  const [categories, siteConfig] = await Promise.all([
    getCategories(),
    getSiteConfig(),
  ]);

  const whatsappNumber = formatWhatsAppNumber(
    typeof siteConfig?.contact?.whatsapp === "string"
      ? siteConfig.contact.whatsapp
      : (siteConfig?.contact?.whatsapp as any)?.number || siteConfig?.contact?.phone
  );

  return (
    <main className="min-h-screen" style={{ background: "var(--pf-bg)" }}>
      {/* Background radial gradient to look premium */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, var(--pf-gradient-start) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, var(--pf-gradient-end) 0%, transparent 60%)",
        }}
      />
      <div className="relative z-10">
        <ContactForm categories={categories} whatsappNumber={whatsappNumber} />
        <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-8">
          <div className="rounded-3xl border border-pf-border bg-pf-surface p-6 text-sm leading-7 text-pf-text-secondary shadow-[var(--pf-card-shadow)] sm:p-8">
            <h2 className="text-xl font-bold text-pf-text">Business and support details</h2>
            {siteConfig?.legal?.operatorName && (
              <p className="mt-4"><strong className="text-pf-text">Operated by:</strong> {siteConfig.legal.operatorName}</p>
            )}
            {siteConfig?.legal?.businessAddress && (
              <p className="mt-2 whitespace-pre-line"><strong className="text-pf-text">Business address:</strong> {siteConfig.legal.businessAddress}</p>
            )}
            {siteConfig?.contact?.email && (
              <p className="mt-2"><strong className="text-pf-text">Email:</strong> <a className="text-pf-accent underline" href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a></p>
            )}
            {siteConfig?.contact?.phone && (
              <p className="mt-2">
                <strong className="text-pf-text">Phone:</strong>{" "}
                <a
                  className="text-pf-accent underline"
                  href={`tel:${siteConfig.contact.phone.replace(/[^\d+]/g, "")}`}
                >
                  {siteConfig.contact.phone}
                </a>
              </p>
            )}
            {siteConfig?.legal?.grievanceOfficerName && (
              <p className="mt-2"><strong className="text-pf-text">Grievance Officer:</strong> {siteConfig.legal.grievanceOfficerName}</p>
            )}
            {siteConfig?.legal?.grievanceEmail && (
              <p className="mt-2"><strong className="text-pf-text">Grievance email:</strong> <a className="text-pf-accent underline" href={`mailto:${siteConfig.legal.grievanceEmail}`}>{siteConfig.legal.grievanceEmail}</a></p>
            )}
            {siteConfig?.legal?.grievancePhone && (
              <p className="mt-2"><strong className="text-pf-text">Grievance phone:</strong> {siteConfig.legal.grievancePhone}</p>
            )}
            {siteConfig?.legal?.supportHours && (
              <p className="mt-2"><strong className="text-pf-text">Support hours:</strong> {siteConfig.legal.supportHours}</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
