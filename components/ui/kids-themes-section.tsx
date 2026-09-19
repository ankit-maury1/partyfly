"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import SectionHeading from "@/components/ui/section-heading";

export default function KidsThemesSection({ kidsThemes }: { kidsThemes: any[] }) {
  const [filter, setFilter] = useState<"boy" | "girl">("boy");

  const handleFilterChange = (newFilter: "boy" | "girl") => {
    if (newFilter === filter) return;
    setFilter(newFilter);
  };

  const filteredThemes = useMemo(() => {
    return (kidsThemes || []).filter((theme) => {
      const tGender = theme.gender || "both";
      if (tGender === "both") return true;
      return tGender === filter;
    });
  }, [kidsThemes, filter]);

  return (
    <section id="kids-themes" className="px-2 pt-6 pb-2 sm:px-8 sm:py-10 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <SectionHeading heading="Kid's Theme Decoration" />

        {/* High-Visibility Gender Toggle */}
        <div className="flex justify-center mb-6">
          <div className="relative flex items-center p-1 rounded-full bg-(--pf-surface) border border-(--pf-border) shadow-md w-64 h-12">
            {/* Sliding Active Pill */}
            <div
              className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full transition-all duration-200 ease-out shadow-md pointer-events-none"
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
              👦 Boy
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange("girl")}
              className={`relative z-10 w-1/2 h-full flex items-center justify-center text-sm font-bold transition-colors duration-150 cursor-pointer ${filter === "girl" ? "text-white" : "text-(--pf-text-secondary) hover:text-(--pf-text)"
                }`}
            >
              👧 Girl
            </button>
          </div>
        </div>

        <div
          key={filter}
          className="grid grid-cols-3 gap-2.5 sm:gap-4 sm:grid-cols-4 lg:grid-cols-6 min-h-[150px]"
        >
          {filteredThemes.length > 0 ? (
            filteredThemes.map((theme: any) => (
              <div key={theme.slug || theme._id} className="h-full">
                <Link
                  href={`/services?theme=${theme.shortId ? `${theme.slug}-${theme.shortId}` : theme.slug}`}
                  prefetch={false}
                  className="glass-card group flex flex-col items-center justify-start gap-1.5 rounded-2xl p-2.5 text-center transition-all duration-200
                             active:scale-95 sm:rounded-3xl sm:gap-3 sm:p-4 h-full border border-(--pf-border) bg-(--pf-surface) hover:border-pf-accent"
                >
                  {/* Larger image area: h-24 w-full on mobile, h-28 w-28 on sm */}
                  <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl shadow-md sm:h-28 sm:w-28 sm:rounded-full transition-transform duration-200 group-hover:scale-105">
                    {theme.imageUrl ? (
                      <Image src={theme.imageUrl} alt={theme.name} fill sizes="(max-width: 640px) 112px, 128px" className="object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-(--pf-accent-soft) text-2xl font-bold text-pf-accent">
                        {theme.name?.[0]?.toUpperCase() || "T"}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-center justify-center w-full grow mt-0.5">
                    <h3 className="text-xs font-bold text-(--pf-text) leading-tight sm:text-sm line-clamp-2">{theme.name}</h3>
                    {/* <p className="mt-0.5 text-[10px] text-(--pf-text-muted) sm:mt-1 sm:text-xs hidden sm:block">
                      {theme.count} {theme.count === 1 ? 'Theme' : 'Themes'}
                    </p> */}
                  </div>
                </Link>
              </div>
            ))
          ) : (
            <div className="col-span-3 sm:col-span-4 lg:col-span-6 flex items-center justify-center h-32 text-sm text-(--pf-text-secondary)">
              No themes found for this gender yet.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

