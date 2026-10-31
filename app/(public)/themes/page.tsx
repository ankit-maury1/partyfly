import Image from "next/image";
import Link from "next/link";
import { getCategories, getKidsThemes, getSiteConfig } from "@/lib/data-fetchers";
import { getWhatsAppUrl } from "@/config/site-config";
import WhatsAppCTAButton from "@/components/ui/whatsapp-cta-button";

// Revalidate every 5 minutes for themes list
export const revalidate = 300;

export const metadata = {
  title: "Party Themes | PartyFly",
  description:
    "Explore our wide range of party themes — from kids themes to anniversary and wedding decorations. Discover magical theme ideas in Kolkata.",
};

// ── Icon decorations ─────────────────────────────────
const THEME_EMOJIS: Record<string, string> = {
  birthday: "🎂",
  anniversary: "💍",
  wedding: "💒",
  "baby shower": "👶",
  engagement: "💎",
  corporate: "💼",
  graduation: "🎓",
  halloween: "🎃",
  christmas: "🎄",
  eid: "🌙",
  diwali: "🪔",
  navratri: "💃",
  "new year": "🎆",
  holi: "🌈",
  valentine: "❤️",
  disco: "🪩",
  jungle: "🌿",
  princess: "👑",
  superhero: "🦸",
  unicorn: "🦄",
  dinosaur: "🦕",
  ocean: "🐠",
  space: "🚀",
  fairy: "🧚",
  default: "✨",
};

function getEmoji(name: string) {
  const lower = name.toLowerCase();
  for (const key of Object.keys(THEME_EMOJIS)) {
    if (lower.includes(key)) return THEME_EMOJIS[key];
  }
  return THEME_EMOJIS.default;
}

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

  const boyThemes = kidsThemes.filter(
    (t: any) => t.gender === "boy" || t.gender === "both"
  );
  const girlThemes = kidsThemes.filter(
    (t: any) => t.gender === "girl" || t.gender === "both"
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
            ✨ Crafted with love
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
              href="#categories"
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
              🎠 Kids Themes
            </a>
          </div>
        </div>
      </section>

      {/* ── All Event Categories ──────────────────────────────── */}
      <section id="categories" className="px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 sm:mb-8">
            <h2
              className="text-2xl font-black sm:text-3xl"
              style={{ color: "var(--pf-text)" }}
            >
              Event Categories
            </h2>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--pf-text-secondary)" }}
            >
              Choose the type of event and explore dedicated theme packages
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
            {categories.map((cat: any) => (
              <Link
                key={cat.slug}
                href={`/services?category=${cat.shortId ? `${cat.slug}-${cat.shortId}` : cat.slug}`}
                prefetch={false}
                className="group relative flex flex-col items-center gap-3 rounded-2xl p-4 text-center transition-all duration-300 active:scale-95 hover:-translate-y-1 sm:p-5"
                style={{
                  background: "var(--pf-surface)",
                  border: "1px solid var(--pf-border)",
                }}
              >
                {/* Hover glow */}
                <div
                  className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--pf-accent-soft) 0%, transparent 100%)",
                  }}
                />

                {/* Image or emoji */}
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full shadow-lg sm:h-20 sm:w-20 ring-2 ring-transparent group-hover:ring-[var(--pf-accent)] transition-all duration-300">
                  {cat.imageUrl ? (
                    <Image
                      src={cat.imageUrl}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 64px, 80px"
                      className="object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center text-3xl"
                      style={{
                        background:
                          "linear-gradient(135deg, var(--pf-accent-soft), var(--pf-surface))",
                      }}
                    >
                      {cat.icon || getEmoji(cat.name)}
                    </div>
                  )}
                </div>

                <div className="relative z-10">
                  <h3
                    className="text-sm font-bold leading-tight sm:text-base line-clamp-2"
                    style={{ color: "var(--pf-text)" }}
                  >
                    {cat.name}
                  </h3>
                  <p
                    className="mt-0.5 text-xs"
                    style={{ color: "var(--pf-text-muted)" }}
                  >
                    {cat.count} {cat.count === 1 ? "Service" : "Services"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Divider ───────────────────────────────────────────── */}
      <div
        className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12"
        style={{ height: "1px", background: "var(--pf-border)" }}
      />

      {/* ── Kids Themes Section ───────────────────────────────── */}
      <section
        id="kids-themes"
        className="px-4 py-8 sm:px-8 sm:py-12 lg:px-12"
        style={{ background: "var(--pf-bg-alt)" }}
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 sm:mb-8">
            <h2
              className="text-2xl font-black sm:text-3xl"
              style={{ color: "var(--pf-text)" }}
            >
              🎠 Kids Theme Decorations
            </h2>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--pf-text-secondary)" }}
            >
              Magical themes for little ones — from superheroes to fairy tales
            </p>
          </div>

          {/* Boy Themes */}
          {boyThemes.length > 0 && (
            <div className="mb-8">
              <div className="mb-4 flex items-center gap-2">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-base"
                  style={{ background: "rgba(56, 189, 248, 0.15)" }}
                >
                  👦
                </span>
                <h3
                  className="text-base font-bold sm:text-lg"
                  style={{ color: "var(--pf-text)" }}
                >
                  Boy Themes
                </h3>
                <div
                  className="flex-1 ml-2 h-px"
                  style={{ background: "var(--pf-border)" }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 sm:gap-3">
                {boyThemes.map((theme: any) => (
                  <Link
                    key={theme.slug || theme._id}
                    href={`/services?theme=${theme.shortId ? `${theme.slug}-${theme.shortId}` : theme.slug}`}
                    prefetch={false}
                    className="group flex flex-col items-center gap-2 rounded-2xl p-2.5 text-center transition-all duration-200 active:scale-95 hover:-translate-y-0.5 sm:p-3"
                    style={{
                      background: "var(--pf-surface)",
                      border: "1px solid var(--pf-border)",
                    }}
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl shadow-md sm:h-20 sm:w-20 transition-transform duration-200 group-hover:scale-105">
                      {theme.imageUrl ? (
                        <Image
                          src={theme.imageUrl}
                          alt={theme.name}
                          fill
                          sizes="(max-width: 640px) 64px, 80px"
                          className="object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center text-lg font-bold text-sky-500"
                          style={{ background: "rgba(56, 189, 248, 0.1)" }}
                        >
                          {theme.name?.[0]?.toUpperCase() || "T"}
                        </div>
                      )}
                    </div>
                    <p
                      className="text-[11px] font-semibold leading-tight line-clamp-2 sm:text-xs"
                      style={{ color: "var(--pf-text)" }}
                    >
                      {theme.name}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Girl Themes */}
          {girlThemes.length > 0 && (
            <div>
              <div className="mb-4 flex items-center gap-2">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-base"
                  style={{ background: "rgba(236, 72, 153, 0.15)" }}
                >
                  👧
                </span>
                <h3
                  className="text-base font-bold sm:text-lg"
                  style={{ color: "var(--pf-text)" }}
                >
                  Girl Themes
                </h3>
                <div
                  className="flex-1 ml-2 h-px"
                  style={{ background: "var(--pf-border)" }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 sm:gap-3">
                {girlThemes.map((theme: any) => (
                  <Link
                    key={theme.slug || theme._id}
                    href={`/services?theme=${theme.shortId ? `${theme.slug}-${theme.shortId}` : theme.slug}`}
                    prefetch={false}
                    className="group flex flex-col items-center gap-2 rounded-2xl p-2.5 text-center transition-all duration-200 active:scale-95 hover:-translate-y-0.5 sm:p-3"
                    style={{
                      background: "var(--pf-surface)",
                      border: "1px solid var(--pf-border)",
                    }}
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl shadow-md sm:h-20 sm:w-20 transition-transform duration-200 group-hover:scale-105">
                      {theme.imageUrl ? (
                        <Image
                          src={theme.imageUrl}
                          alt={theme.name}
                          fill
                          sizes="(max-width: 640px) 64px, 80px"
                          className="object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center text-lg font-bold text-pink-500"
                          style={{ background: "rgba(236, 72, 153, 0.1)" }}
                        >
                          {theme.name?.[0]?.toUpperCase() || "T"}
                        </div>
                      )}
                    </div>
                    <p
                      className="text-[11px] font-semibold leading-tight line-clamp-2 sm:text-xs"
                      style={{ color: "var(--pf-text)" }}
                    >
                      {theme.name}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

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
            <span className="text-4xl sm:text-5xl">🎉</span>
            <h2 className="mt-4 text-2xl font-black text-white sm:text-3xl lg:text-4xl">
              Can't Find Your Theme?
            </h2>
            <p className="mt-3 text-sm text-white/80 max-w-md mx-auto sm:text-base">
              We create fully custom themes tailored to your vision. Just tell
              us your dream and we'll bring it to life!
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
