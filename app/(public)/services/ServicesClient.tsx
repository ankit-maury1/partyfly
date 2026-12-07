"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import ServiceCard from "@/components/ui/service-card";
import { formatDisplaySlug } from "@/lib/format";
import type { ICategory, IService } from "@/types";

type SortOption = "popular" | "price-asc" | "price-desc" | "discount";
type PriceTier = "all" | "under5k" | "5k-15k" | "15k+";

interface ServicesClientProps {
  featuredServices: IService[];
  otherServices: IService[];
  isFiltering: boolean;
  filteredServices: IService[];
  categories?: Pick<ICategory, "name" | "slug" | "shortId">[];
}

function getDiscountPercent(service: IService): number {
  const actual = Number(service.priceActual);
  const discounted = Number(service.priceDiscounted);
  if (!actual || !discounted || actual <= discounted) return 0;
  return Math.round(((actual - discounted) / actual) * 100);
}

function sortServices(list: IService[], sortBy: SortOption): IService[] {
  if (sortBy === "popular") return list;
  const copy = [...list];
  if (sortBy === "price-asc") {
    return copy.sort((a, b) => (a.priceDiscounted || 0) - (b.priceDiscounted || 0));
  }
  if (sortBy === "price-desc") {
    return copy.sort((a, b) => (b.priceDiscounted || 0) - (a.priceDiscounted || 0));
  }
  if (sortBy === "discount") {
    return copy.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
  }
  return copy;
}

function matchesCategorySlug(service: IService, selectedCategory: string): boolean {
  if (selectedCategory === "all") return true;
  const raw = Array.isArray(service.category)
    ? service.category
    : service.category
      ? [service.category]
      : [];
  const target = selectedCategory.toLowerCase().trim();
  return raw.some((item) => {
    const norm = String(item).toLowerCase().trim();
    const formatted = formatDisplaySlug(norm).toLowerCase();
    return norm === target || formatted === target || norm.includes(target);
  });
}

const SORT_OPTIONS: { value: SortOption; label: string; shortLabel: string }[] = [
  { value: "popular", label: "Popular", shortLabel: "Popular" },
  { value: "price-asc", label: "Price: Low to High", shortLabel: "Low-High" },
  { value: "price-desc", label: "Price: High to Low", shortLabel: "High-Low" },
  { value: "discount", label: "Highest Savings", shortLabel: "Savings" },
];

const PRICE_TIERS: { key: PriceTier; label: string }[] = [
  { key: "all", label: "All Budgets" },
  { key: "under5k", label: "Under ₹5,000" },
  { key: "5k-15k", label: "₹5,000 – ₹15,000" },
  { key: "15k+", label: "₹15,000+ (Grand)" },
];

export default function ServicesClient({
  featuredServices,
  otherServices,
  isFiltering,
  filteredServices,
  categories = [],
}: ServicesClientProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("popular");
  const [priceTier, setPriceTier] = useState<PriceTier>("all");
  const [discountedOnly, setDiscountedOnly] = useState(false);

  // Sheet states
  const [activeSheet, setActiveSheet] = useState<"filter" | "sort" | null>(null);
  const [draftTier, setDraftTier] = useState<PriceTier>("all");
  const [draftDiscounted, setDraftDiscounted] = useState(false);

  const allServices = useMemo(
    () => (isFiltering ? filteredServices : [...featuredServices, ...otherServices]),
    [isFiltering, filteredServices, featuredServices, otherServices]
  );

  // Derive category chips that actually have matching services
  const categoryChips = useMemo(() => {
    if (isFiltering || categories.length === 0) return [];
    const seen = new Set<string>();
    return categories
      .filter((cat) => {
        const key = (cat.slug || cat.name || "").toLowerCase().trim();
        if (!key || seen.has(key)) return false;
        const hasMatch = allServices.some((s) => matchesCategorySlug(s, key));
        if (hasMatch) seen.add(key);
        return hasMatch;
      })
      .map((cat) => ({
        key: (cat.slug || cat.name || "").toLowerCase().trim(),
        label: cat.name || formatDisplaySlug(cat.slug),
      }));
  }, [categories, allServices, isFiltering]);

  const activeFilterCount = (priceTier !== "all" ? 1 : 0) + (discountedOnly ? 1 : 0);
  const hasClientFilters =
    query.trim().length > 0 ||
    selectedCategory !== "all" ||
    sortBy !== "popular" ||
    activeFilterCount > 0;

  const activeList = useMemo(() => {
    const q = query.toLowerCase().trim();
    const filtered = allServices.filter((s) => {
      if (!isFiltering && selectedCategory !== "all" && !matchesCategorySlug(s, selectedCategory)) {
        return false;
      }
      const price = s.priceDiscounted || 0;
      if (priceTier === "under5k" && price >= 5000) return false;
      if (priceTier === "5k-15k" && (price < 5000 || price > 15000)) return false;
      if (priceTier === "15k+" && price <= 15000) return false;
      if (discountedOnly && getDiscountPercent(s) < 10) return false;

      if (!q) return true;
      const cats = Array.isArray(s.category) ? s.category.join(" ") : s.category ?? "";
      const themes = Array.isArray(s.theme) ? s.theme.join(" ") : s.theme ?? "";
      const feats = Array.isArray(s.features) ? s.features.join(" ") : "";
      return (
        s.title.toLowerCase().includes(q) ||
        cats.toLowerCase().includes(q) ||
        themes.toLowerCase().includes(q) ||
        feats.toLowerCase().includes(q)
      );
    });
    return sortServices(filtered, sortBy);
  }, [allServices, isFiltering, selectedCategory, priceTier, discountedOnly, query, sortBy]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeSheet) setActiveSheet(null);
        else if (query) setQuery("");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [query, activeSheet]);

  const clearClientFilters = () => {
    setQuery("");
    setSelectedCategory("all");
    setSortBy("popular");
    setPriceTier("all");
    setDiscountedOnly(false);
  };

  const openFilterSheet = () => {
    setDraftTier(priceTier);
    setDraftDiscounted(discountedOnly);
    setActiveSheet("filter");
  };

  const currentSortShort = SORT_OPTIONS.find((o) => o.value === sortBy)?.shortLabel ?? "Popular";
  const showUnifiedGrid = isFiltering || hasClientFilters;

  return (
    <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 pt-4 pb-12">
      {/* ── Page Header Row ──────────────────────────────── */}
      {/* <div className="flex items-baseline justify-between mb-3">
        <h1 className="text-[22px] sm:text-3xl font-bold tracking-tight text-[var(--pf-text)]">
          Services
        </h1>
        <span
          aria-live="polite"
          className="text-[12px] font-medium text-[var(--pf-text-muted)] tabular-nums"
        >
          {activeList.length} of {allServices.length} setups
        </span>
      </div> */}

      {/* ── Clean Full-Width Search Bar ──────────────────── */}
      <div className="relative mb-3" id="services-search-bar">
        <svg
          className="w-4 h-4 text-[var(--pf-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path strokeLinecap="round" d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search "Space theme", "1st Birthday"...'
          className="w-full h-11 pl-10 pr-9 rounded-2xl bg-[var(--pf-surface)] border border-[var(--pf-border)] text-[13.5px] text-[var(--pf-text)] placeholder:text-[var(--pf-text-muted)] focus:outline-none focus:border-[var(--pf-accent)]/60 focus:ring-2 focus:ring-[var(--pf-accent)]/10 transition shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          id="services-search-input"
          aria-label="Search decoration services"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[var(--pf-bg-alt)] hover:opacity-80 text-[var(--pf-text-secondary)] flex items-center justify-center transition"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        )}
      </div>

      {/* ── Horizontal Scrollable Category Chips ─────────── */}
      {categoryChips.length > 0 && (
        <nav
          aria-label="Filter by category"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 mb-3"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === "all"}
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 h-8 px-3.5 rounded-full text-[12px] font-semibold transition active:scale-95 ${
              selectedCategory === "all"
                ? "bg-[var(--pf-accent)] text-white shadow-sm"
                : "bg-[var(--pf-surface)] text-[var(--pf-text-secondary)] border border-[var(--pf-border)] hover:bg-[var(--pf-bg-alt)]"
            }`}
          >
            All
          </button>
          {categoryChips.map((category) => (
            <button
              key={category.key}
              type="button"
              aria-pressed={selectedCategory === category.key}
              onClick={() => setSelectedCategory(category.key)}
              className={`shrink-0 h-8 px-3.5 rounded-full text-[12px] font-semibold transition active:scale-95 ${
                selectedCategory === category.key
                  ? "bg-[var(--pf-accent)] text-white shadow-sm"
                  : "bg-[var(--pf-surface)] text-[var(--pf-text-secondary)] border border-[var(--pf-border)] hover:bg-[var(--pf-bg-alt)]"
              }`}
            >
              {category.label}
            </button>
          ))}
        </nav>
      )}

      {/* ── Labeled Filter & Sort Pill Bar ───────────────── */}
      <div className="flex items-center gap-2 mb-4">
        <button
          type="button"
          onClick={openFilterSheet}
          className={`flex items-center gap-1.5 h-9 px-3.5 rounded-full border text-[12.5px] font-semibold active:scale-[0.98] transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] ${
            activeFilterCount > 0
              ? "bg-[var(--pf-accent-soft)] border-[var(--pf-accent)] text-[var(--pf-accent)]"
              : "bg-[var(--pf-surface)] border-[var(--pf-border)] text-[var(--pf-text)] hover:bg-[var(--pf-bg-alt)]"
          }`}
        >
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M6 12h12m-9 6h6" />
          </svg>
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--pf-accent)] text-white text-[10px] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSheet("sort")}
          className={`flex items-center gap-1.5 h-9 px-3.5 rounded-full border text-[12.5px] font-semibold active:scale-[0.98] transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] ${
            sortBy !== "popular"
              ? "bg-[var(--pf-accent-soft)] border-[var(--pf-accent)] text-[var(--pf-accent)]"
              : "bg-[var(--pf-surface)] border-[var(--pf-border)] text-[var(--pf-text)] hover:bg-[var(--pf-bg-alt)]"
          }`}
        >
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 7h11M3 12h7m-7 5h4m10-1v-10m0 0-3 3m3-3 3 3"
            />
          </svg>
          <span>Sort: {currentSortShort}</span>
          <svg className="w-3.5 h-3.5 opacity-60" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      {/* ── Results Grid ─────────────────────────────────── */}
      {showUnifiedGrid ? (
        activeList.length === 0 ? (
          <section className="py-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--pf-surface)] border border-[var(--pf-border)] flex items-center justify-center mx-auto mb-3 text-[var(--pf-text-muted)]">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="m20 20-3.5-3.5" />
              </svg>
            </div>
            <p className="text-[14px] font-semibold text-[var(--pf-text)]">
              No setups match your filters
            </p>
            <p className="text-[12px] text-[var(--pf-text-secondary)] mt-1 mb-4">
              {query
                ? `No setups matched "${query}". Try clearing your search or price filters.`
                : "Try clearing your search or price filters."}
            </p>
            {hasClientFilters ? (
              <button
                type="button"
                onClick={clearClientFilters}
                className="px-4 py-2 rounded-full bg-[var(--pf-accent)] text-white text-[12.5px] font-semibold shadow-sm active:scale-95 transition"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                href="/services"
                className="inline-block px-4 py-2 rounded-full bg-[var(--pf-accent)] text-white text-[12.5px] font-semibold shadow-sm active:scale-95 transition"
              >
                View All Services
              </Link>
            )}
          </section>
        ) : (
          <section>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {activeList.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          </section>
        )
      ) : (
        <div className="space-y-6">
          {featuredServices.length > 0 && (
            <section>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {featuredServices.map((service) => (
                  <ServiceCard key={service._id} service={service} />
                ))}
              </div>
            </section>
          )}

          {otherServices.length > 0 && (
            <section>
              {featuredServices.length > 0 && (
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--pf-text-muted)]">
                  More Setups
                </h2>
              )}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {otherServices.map((service) => (
                  <ServiceCard key={service._id} service={service} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ── Filter & Sort Bottom Sheet / Modal ───────────── */}
      {activeSheet && (
        <div
          className="fixed inset-0 z-[85] bg-black/45 backdrop-blur-[2px] flex items-end md:items-center md:justify-center animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveSheet(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeSheet === "filter" ? "Filter Setups" : "Sort By"}
            className="w-full md:max-w-md bg-[var(--pf-surface)] rounded-t-3xl md:rounded-3xl shadow-2xl border-t md:border border-[var(--pf-border)] overflow-hidden animate-in slide-in-from-bottom duration-250"
          >
            {/* Drag Handle (Mobile) */}
            <div className="pt-2.5 pb-1 flex justify-center md:hidden">
              <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
            </div>

            {activeSheet === "filter" && (
              <div className="px-4 pb-6 pt-3 md:p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[16px] font-bold text-[var(--pf-text)]">Filter Setups</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setPriceTier("all");
                      setDiscountedOnly(false);
                      setActiveSheet(null);
                    }}
                    className="text-[12px] font-semibold text-[var(--pf-accent)] hover:underline"
                  >
                    Reset
                  </button>
                </div>

                <div className="mb-4">
                  <p className="text-[12px] font-semibold text-[var(--pf-text-secondary)] mb-2">
                    Price Range
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {PRICE_TIERS.map((tier) => {
                      const active = draftTier === tier.key;
                      return (
                        <button
                          key={tier.key}
                          type="button"
                          onClick={() => setDraftTier(tier.key)}
                          className={`py-2.5 px-3 rounded-xl border text-[12.5px] font-semibold transition ${
                            active
                              ? "bg-[var(--pf-accent-soft)] border-[var(--pf-accent)] text-[var(--pf-accent)]"
                              : "bg-[var(--pf-surface)] border-[var(--pf-border)] text-[var(--pf-text)] hover:bg-[var(--pf-bg-alt)]"
                          }`}
                        >
                          {tier.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--pf-bg)] border border-[var(--pf-border)] mb-5 cursor-pointer">
                  <div>
                    <div className="text-[13px] font-semibold text-[var(--pf-text)]">
                      Discounted Setups Only
                    </div>
                    <div className="text-[11px] text-[var(--pf-text-secondary)]">
                      Show setups with 10% OFF or more
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftDiscounted}
                    onChange={(e) => setDraftDiscounted(e.target.checked)}
                    className="w-4 h-4 accent-[#D93B6B] rounded"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setPriceTier(draftTier);
                    setDiscountedOnly(draftDiscounted);
                    setActiveSheet(null);
                  }}
                  className="w-full h-11 rounded-xl bg-[var(--pf-accent)] hover:bg-[var(--pf-accent-hover)] text-white text-[13.5px] font-bold active:scale-[0.98] transition"
                >
                  Apply Filters
                </button>
              </div>
            )}

            {activeSheet === "sort" && (
              <div className="px-4 pb-6 pt-3 md:p-5">
                <h2 className="text-[16px] font-bold text-[var(--pf-text)] mb-3">Sort By</h2>
                <div className="space-y-2">
                  {SORT_OPTIONS.map((opt) => {
                    const active = sortBy === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setSortBy(opt.value);
                          setActiveSheet(null);
                        }}
                        className={`w-full py-3 px-3.5 rounded-xl border flex items-center justify-between text-[13px] font-semibold transition ${
                          active
                            ? "bg-[var(--pf-accent-soft)] border-[var(--pf-accent)] text-[var(--pf-accent)]"
                            : "bg-[var(--pf-surface)] border-[var(--pf-border)] text-[var(--pf-text)] hover:bg-[var(--pf-bg-alt)]"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <span>●</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
