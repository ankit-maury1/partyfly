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
      </div>
    </main>
  );
}
