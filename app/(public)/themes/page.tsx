import { getCategories, getKidsThemes, getSiteConfig } from "@/lib/data-fetchers";
import { getWhatsAppUrl } from "@/config/site-config";
import WhatsAppCTAButton from "@/components/ui/whatsapp-cta-button";
import CelebrationsSection from "@/components/ui/celebrations-section";
import KidsThemesSection from "@/components/ui/kids-themes-section";

// Revalidate every 5 minutes for themes list
export const revalidate = 300;

export const metadata = {
  title: "Party Themes | PartyFly",
  description:
    "Explore our wide range of party themes — from kids themes to anniversary and wedding decorations. Discover magical theme ideas in Kolkata.",
};

export default async function ThemesPage() {
  const [categories, kidsThemes, siteConfig] = await Promise.all([
    getCategories(),
    getKidsThemes(),
    getSiteConfig(),
  ]);

  const customThemeWhatsAppUrl = getWhatsAppUrl(
    siteConfig,
    "Hi PartyFly! I couldn't find the theme I'm looking for on your website. Can you help me create a custom theme?"
  );

  return (
    <main className="min-h-screen" style={{ background: "var(--pf-bg)" }}>
      {/* ── Hero Banner ──────────────────────────────────────── */}
      <section className="relative overflow-hidden px-5 pt-10 pb-8 sm:px-8 sm:pt-16 sm:pb-12 lg:px-12">
        {/* Background gradient */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 60% 0%, var(--pf-gradient-start) 0%, transparent 60%), radial-gradient(ellipse at 10% 80%, var(--pf-gradient-end) 0%, transparent 60%)",
          }}
        />

        <div className="mx-auto max-w-7xl relative z-10">
          <p
            className="mb-3 text-[11px] font-bold uppercase tracking-[0.3em] sm:text-xs sm:tracking-[0.25em]"
            style={{ color: "var(--pf-accent)" }}
          >
            Crafted with care
          </p>
          <h1
            className="text-3xl font-black leading-tight sm:text-5xl lg:text-6xl"
            style={{ color: "var(--pf-text)" }}
          >
            Magical{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(to right, var(--pf-gradient-start), var(--pf-gradient-mid), var(--pf-gradient-end))",
              }}
            >
              Party Themes
            </span>
          </h1>
          <p
            className="mt-4 max-w-xl text-sm leading-relaxed sm:text-base"
            style={{ color: "var(--pf-text-secondary)" }}
          >
            From dreamy princess setups to epic superhero adventures — explore
            our curated themes and make every celebration unforgettable.
          </p>

          {/* Quick action buttons */}
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#celebrations"
              className="rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:scale-105 active:scale-95"
              style={{
                background:
                  "linear-gradient(to right, var(--pf-gradient-start), var(--pf-gradient-end))",
                boxShadow: "0 4px 20px var(--pf-accent-glow)",
              }}
            >
              Browse Categories
            </a>
            <a
              href="#kids-themes"
              className="rounded-full border px-5 py-2.5 text-sm font-semibold transition-all duration-300 hover:scale-105 active:scale-95"
              style={{
                borderColor: "var(--pf-border)",
                color: "var(--pf-text)",
                background: "var(--pf-surface)",
              }}
            >
              Kids Themes
            </a>
          </div>
        </div>
      </section>

      <CelebrationsSection
        heading="Event Categories"
        subtitle="Choose the type of event and explore dedicated decoration packages"
        serverCategories={categories}
      />
      <KidsThemesSection kidsThemes={kidsThemes} />

      {/* ── CTA Banner ───────────────────────────────────────── */}
      <section className="px-4 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div
          className="mx-auto max-w-4xl overflow-hidden rounded-3xl p-8 text-center relative sm:p-12"
          style={{
            background:
              "linear-gradient(135deg, var(--pf-gradient-start), var(--pf-gradient-mid), var(--pf-gradient-end))",
          }}
        >
          <div className="absolute inset-0 opacity-20" style={{ background: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
          <div className="relative z-10">
            <span className="mx-auto block h-12 w-12 rounded-full border-4 border-white/60 sm:h-14 sm:w-14" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-black text-white sm:text-3xl lg:text-4xl">
              Can&apos;t Find Your Theme?
            </h2>
            <p className="mt-3 text-sm text-white/80 max-w-md mx-auto sm:text-base">
              We create fully custom themes tailored to your vision. Just tell
              us your dream and we&apos;ll bring it to life!
            </p>
            <WhatsAppCTAButton
              href={customThemeWhatsAppUrl}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold shadow-xl transition-all duration-300 hover:scale-105 active:scale-95"
              style={{
                color: "var(--pf-gradient-start)",
              }}
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              Chat with Us on WhatsApp
            </WhatsAppCTAButton>
          </div>
        </div>
      </section>
    </main>
  );
}
