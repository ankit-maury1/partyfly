"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import SectionHeading from "@/components/ui/section-heading";

export default function KidsThemesSection({ kidsThemes }: { kidsThemes: any[] }) {
  const [filter, setFilter] = useState<"boy" | "girl">("boy");
  const [direction, setDirection] = useState<"right" | "left">("right");

  const handleFilterChange = (newFilter: "boy" | "girl") => {
    if (newFilter === filter) return;
    
    setDirection(newFilter === "girl" ? "right" : "left");
    setFilter(newFilter);
  };

  const filteredThemes = kidsThemes.filter((theme) => {
    const tGender = theme.gender || "both";
    if (tGender === "both") return true;
    return tGender === filter;
  });

  return (
    <section id="kids-themes" className="px-2 pt-6 pb-2 sm:px-8 sm:py-10 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <SectionHeading heading="Kid's Theme Decoration" />

        {/* Premium Slider Toggle */}
        <div className="flex justify-center mb-8 animate-fade-in-up">
          <div className="relative flex items-center p-1 rounded-full bg-[var(--pf-bg-alt)] border border-[var(--pf-border)] shadow-inner w-64 h-12">
            {/* Sliding Active Pill */}
            <div 
              className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full transition-all duration-1000 ease-out shadow-md pointer-events-none"
              style={{
                left: filter === "boy" ? "4px" : "calc(50% + 2px)",
                backgroundColor: filter === "boy" ? "var(--pf-accent)" : "#fce7f3", // Light pink for girl
                opacity: filter === "boy" ? 0.9 : 1
              }}
            />

            <button
              onClick={() => handleFilterChange("boy")}
              className={`relative z-10 w-1/2 h-full flex items-center justify-center text-sm font-bold transition-colors duration-300 cursor-pointer ${
                filter === "boy" ? "text-white" : "text-pf-text-secondary hover:text-pf-text"
              }`}
            >
              Boy
            </button>
            <button
              onClick={() => handleFilterChange("girl")}
              className={`relative z-10 w-1/2 h-full flex items-center justify-center text-sm font-bold transition-colors duration-300 cursor-pointer ${
                filter === "girl" ? "text-pink-900" : "text-pf-text-secondary hover:text-pf-text"
              }`}
            >
              Girl
            </button>
          </div>
        </div>

        <div 
          key={filter} 
          className={`grid grid-cols-4 gap-2 sm:gap-6 lg:grid-cols-6 min-h-[150px] ${direction === 'right' ? 'animate-slide-right' : 'animate-slide-left'}`}
        >
          {filteredThemes.length > 0 ? (
            filteredThemes.map((theme: any) => (
              <div key={theme.slug} className="h-full">
                <Link
                  href={`/services?theme=${theme.shortId ? `${theme.slug}-${theme.shortId}` : theme.slug}`}
                  className="glass-card group flex flex-col items-center justify-start gap-2 rounded-xl p-2 text-center transition-all duration-400
                             active:scale-95 sm:rounded-3xl sm:gap-4 sm:p-5 h-full"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full shadow-md sm:h-24 sm:w-24 transition-transform duration-300 group-hover:scale-105">
                    {theme.imageUrl ? (
                      <Image src={theme.imageUrl} alt={theme.name} fill sizes="(max-width: 640px) 56px, 96px" className="object-cover" />
                    ) : (
                      <div className={`flex h-full w-full items-center justify-center bg-linear-to-br ${theme.gradient} text-2xl sm:text-4xl`}>
                        {theme.icon}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-center justify-center w-full grow">
                    <h3 className="text-[10px] font-bold text-(--pf-text) leading-tight sm:text-base line-clamp-2">{theme.name}</h3>
                    <p className="mt-0.5 text-[9px] text-(--pf-text-muted) sm:mt-1 sm:text-xs hidden sm:block">
                      {theme.count} {theme.count === 1 ? 'Theme' : 'Themes'}
                    </p>
                  </div>
                </Link>
              </div>
            ))
          ) : (
            <div className="col-span-4 lg:col-span-6 flex items-center justify-center h-32 text-sm text-pf-text-secondary">
              No themes found for this gender yet.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
