"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import SafeImage from "./safe-image";
import SectionHeading from "@/components/ui/section-heading";

export default function KidsThemesSection({ kidsThemes }: { kidsThemes: any[] }) {
  const [filter, setFilter] = useState<"boy" | "girl">("boy");
  const [themes, setThemes] = useState(kidsThemes || []);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const handleFilterChange = (newFilter: "boy" | "girl") => {
    if (newFilter === filter) return;
    setFilter(newFilter);
    if (typeof window !== "undefined" && window.location.pathname === "/themes") {
      window.history.replaceState(null, "", `/themes?gender=${newFilter}#kids-themes`);
    }
  };

  // Sync with URL query (?gender=girl / ?gender=boy) and custom event from navbar
  useEffect(() => {
    const handleGenderUpdate = (gender: "boy" | "girl", shouldScroll = false) => {
      setFilter(gender);
      if (shouldScroll) {
        setTimeout(() => {
          const el = document.getElementById("kids-themes");
          if (el) {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }, 120);
      }
    };

    const checkUrl = () => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const genderParam = params.get("gender")?.toLowerCase();
      const hasKidsThemesHash = window.location.hash.toLowerCase().includes("kids-themes");

      if (genderParam === "girl" || genderParam === "boy") {
        handleGenderUpdate(genderParam, hasKidsThemesHash);
      } else if (hasKidsThemesHash) {
        setTimeout(() => {
          const el = document.getElementById("kids-themes");
          if (el) {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }, 120);
      }
    };

    checkUrl();

    const handleCustomEvent = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail === "girl" || detail === "boy") {
        handleGenderUpdate(detail, true);
      }
    };

    window.addEventListener("partyfly:set-kids-theme-gender", handleCustomEvent);
    window.addEventListener("popstate", checkUrl);
    window.addEventListener("hashchange", checkUrl);

    return () => {
      window.removeEventListener("partyfly:set-kids-theme-gender", handleCustomEvent);
      window.removeEventListener("popstate", checkUrl);
      window.removeEventListener("hashchange", checkUrl);
    };
  }, []);

  const filteredThemes = useMemo(() => {
    return themes.filter((theme: any) => {
      const tGender = theme.gender || "both";
      if (tGender === "both") return true;
      return tGender === filter;
    });
  }, [themes, filter]);

  const retryThemes = async () => {
    setRetrying(true);
    setRetryError(null);

    try {
      const response = await fetch("/api/kids-themes", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const refreshedThemes = await response.json();
      if (!Array.isArray(refreshedThemes)) {
        throw new Error("Invalid themes response");
      }

      setThemes(refreshedThemes);
    } catch (error) {
      console.error("[KidsThemesSection] retry failed:", error);
      setRetryError("Unable to load themes right now. Please try again later.");
    } finally {
      setRetrying(false);
    }
  };

  return (
    <section id="kids-themes" className="relative px-4 py-12 sm:px-8 sm:py-16 lg:px-12 scroll-mt-24">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          label="Designed for little legends"
          heading="Kid's Theme Decoration"
          subtitle="Thoughtful, picture-ready setups built around the stories they love."
        />

        {/* High-Visibility Gender Toggle */}
        <div className="flex justify-center mb-6">
          <div className="relative flex h-12 w-64 items-center rounded-full border border-pf-border bg-pf-surface p-1 shadow-[var(--pf-card-shadow)]">
            {/* Sliding Active Pill */}
            <div
              className="pointer-events-none absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full shadow-md transition-all duration-300 ease-out"
              style={{
                left: filter === "boy" ? "4px" : "calc(50% + 2px)",
                background: filter === "boy"
                  ? "linear-gradient(to right, #0284c7, #38bdf8)"
                  : "linear-gradient(to right, #ec4899, #f43f5e)",
              }}
            />

            <button
              type="button"
              onClick={() => handleFilterChange("boy")}
              className={`relative z-10 w-1/2 h-full flex items-center justify-center text-sm font-bold transition-colors duration-150 cursor-pointer ${filter === "boy" ? "text-white" : "text-(--pf-text-secondary) hover:text-(--pf-text)"
                }`}
            >
              Boy
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange("girl")}
              className={`relative z-10 w-1/2 h-full flex items-center justify-center text-sm font-bold transition-colors duration-150 cursor-pointer ${filter === "girl" ? "text-white" : "text-(--pf-text-secondary) hover:text-(--pf-text)"
                }`}
            >
              Girl
            </button>
          </div>
        </div>

        <div
          key={filter}
          className="grid min-h-[150px] grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6 lg:gap-5"
        >
          {filteredThemes.length > 0 ? (
            filteredThemes.map((theme: any) => (
              <div key={theme.slug || theme._id} className="h-full">
                <Link
                  href={`/services?theme=${theme.shortId ? `${theme.slug}-${theme.shortId}` : theme.slug}`}
                  prefetch={false}
                  className="glass-card group flex flex-col items-center justify-start gap-1 rounded-xl p-2 text-center transition-all duration-200
                             active:scale-95 sm:rounded-[1.5rem] sm:gap-3 sm:p-4 h-full border border-pf-border bg-pf-surface shadow-[var(--pf-card-shadow)] hover:-translate-y-1 hover:border-pf-border-hover hover:bg-pf-surface-hover hover:shadow-[var(--pf-card-shadow-hover)]"
                >
                  {/* Image area: square on mobile, h-28 w-28 circular on sm */}
                  <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-lg shadow-xs transition-transform duration-500 group-hover:scale-[1.03] sm:aspect-square sm:h-28 sm:w-28 sm:rounded-full sm:shadow-md">
                    {theme.imageUrl ? (
                      <SafeImage
                        src={theme.imageUrl}
                        alt={theme.altText || theme.name}
                        fill
                        sizes="(max-width: 640px) 112px, (max-width: 1024px) 140px, 160px"
                        className="object-cover"
                        loading="lazy"
                        fallbackTitle={theme.name}
                        useBrandCardFallback={true}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-(--pf-accent-soft) text-xl font-bold text-pf-accent sm:text-2xl">
                        {theme.name?.[0]?.toUpperCase() || "T"}
                      </div>
                    )}
                  </div>
                  <div className="mt-1 flex w-full grow items-center justify-between gap-1 text-left sm:mt-2 sm:gap-2">
                    <h3 className="text-[11px] font-bold leading-tight text-(--pf-text) sm:text-sm line-clamp-2">{theme.name}</h3>
                    <svg className="h-3 w-3 sm:h-4 sm:w-4 shrink-0 text-pf-accent transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </Link>
              </div>
            ))
          ) : (
            <div className="col-span-3 sm:col-span-4 md:col-span-5 lg:col-span-6 flex min-h-32 flex-col items-center justify-center gap-2 text-sm text-(--pf-text-secondary)">
              <p>{retryError || "No themes found for this gender yet."}</p>
              <button
                type="button"
                onClick={retryThemes}
                disabled={retrying}
                className="rounded-full border border-(--pf-border) px-4 py-2 text-xs font-semibold text-(--pf-text) transition-colors hover:border-pf-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                {retrying ? "Trying again..." : "Try again"}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
