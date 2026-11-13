"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import ServiceCard from "./service-card";
import type { IService } from "@/types";

interface CuratedExperienceTabsProps {
  services: IService[];
}

const TABS = [
  { id: "all", label: "🌟 All Featured" },
  { id: "birthday", label: "🎂 Birthdays" },
  { id: "anniversary", label: "💍 Romantic & Anniversary" },
  { id: "kids", label: "🎈 Kids Themes" },
  { id: "baby", label: "👶 Baby Celebrations" },
];

export default function CuratedExperienceTabs({ services = [] }: CuratedExperienceTabsProps) {
  const [activeTab, setActiveTab] = useState("all");

  const filteredServices = useMemo(() => {
    if (!services || services.length === 0) return [];
    if (activeTab === "all") return services.slice(0, 6);

    return services.filter((s) => {
      const cat = Array.isArray(s.category) ? s.category.join(" ").toLowerCase() : (s.category || "").toLowerCase();
      const theme = Array.isArray(s.theme) ? s.theme.join(" ").toLowerCase() : (s.theme || "").toLowerCase();
      const title = (s.title || "").toLowerCase();
      const text = `${cat} ${theme} ${title}`;

      if (activeTab === "birthday") {
        return text.includes("birthday") && !text.includes("kids");
      }
      if (activeTab === "anniversary") {
        return text.includes("anniversary") || text.includes("candlelight") || text.includes("romantic") || text.includes("proposal");
      }
      if (activeTab === "kids") {
        return text.includes("kids") || text.includes("cartoon") || text.includes("superhero");
      }
      if (activeTab === "baby") {
        return text.includes("baby") || text.includes("shower") || text.includes("annaprashan") || text.includes("welcome");
      }
      return true;
    }).slice(0, 6);
  }, [services, activeTab]);

  return (
    <section className="px-4 py-10 sm:px-8 sm:py-16 lg:px-12" aria-labelledby="curated-heading">
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-pf-accent">
              Handcrafted Experiences
            </p>
            <h2 id="curated-heading" className="text-2xl font-black tracking-tight text-pf-text sm:text-3xl lg:text-4xl">
              Cherished Moments, Beautifully Curated
            </h2>
            <p className="mt-1 text-xs text-pf-text-secondary sm:text-sm">
              Discover top-rated decoration setups crafted for your special day
            </p>
          </div>
          <Link
            href="/services"
            className="group hidden items-center gap-1.5 text-xs font-bold text-pf-accent sm:inline-flex hover:underline"
          >
            <span>Explore all services</span>
            <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>

        {/* Filter Tabs (CherishX style pill filter strip) */}
        <div className="no-scrollbar mb-8 flex gap-2 overflow-x-auto pb-2">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all duration-300 ${
                  isActive
                    ? "bg-linear-to-r from-pf-accent to-rose-500 text-white shadow-md shadow-pf-accent-glow"
                    : "border border-pf-border bg-pf-surface text-pf-text-secondary hover:border-pf-border-hover hover:text-pf-text"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Service Grid */}
        {filteredServices.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((service) => (
              <ServiceCard key={service._id} service={service} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-pf-border bg-pf-surface/60 p-10 text-center">
            <p className="text-sm text-pf-text-secondary">
              No matching packages in this tab right now. Explore all our packages in services!
            </p>
            <Link
              href="/services"
              className="mt-3 inline-block rounded-full bg-pf-accent px-5 py-2 text-xs font-bold text-white shadow-sm"
            >
              Browse All Services
            </Link>
          </div>
        )}

        {/* Mobile View All Button */}
        <div className="mt-8 text-center sm:hidden">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 rounded-full border border-pf-border bg-pf-surface px-6 py-2.5 text-xs font-bold text-pf-text shadow-sm"
          >
            <span>View All Packages</span>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}

