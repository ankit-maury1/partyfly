"use client";

import { useState, useMemo, useEffect, useRef, type ReactNode } from "react";
import { MdCheck, MdExpandMore, MdSearch, MdFilterList, MdSort } from "react-icons/md";
import Link from "next/link";
import ServiceCard from "@/components/ui/service-card";
import { formatDisplaySlug } from "@/lib/format";
import type { ICategory, IService } from "@/types";

type SortOption = "featured" | "price-asc" | "price-desc" | "discount";

interface ToolbarMenuProps<T extends string> {
  id: string;
  label: string;
  value: T;
  defaultValue: T;
  options: { value: T; label: string }[];
  icon: ReactNode;
  onChange: (value: T) => void;
}

interface ServicesClientProps {
  featuredServices: IService[];
  otherServices: IService[];
  isFiltering: boolean;
  filteredServices: IService[];
  categories?: Pick<ICategory, "name" | "slug" | "shortId">[];
}

function ToolbarMenu<T extends string>({
  id,
  label,
  value,
  defaultValue,
  options,
  icon,
  onChange,
}: ToolbarMenuProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selectedLabel = options.find((option) => option.value === value)?.label ?? label;

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      ref={rootRef}
      className="relative shrink-0"
      onBlur={(event) => {
        const nextFocused = event.relatedTarget;
        if (!(nextFocused instanceof Node) || !event.currentTarget.contains(nextFocused)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${selectedLabel}`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? `${id}-options` : undefined}
        title={`${label}: ${selectedLabel}`}
        onClick={() => setIsOpen((open) => !open)}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pf-accent ${
          value === defaultValue
            ? "border-pf-border bg-pf-surface text-pf-text-muted hover:border-pf-border-hover"
            : "border-pf-accent bg-pf-accent-soft text-pf-accent"
        }`}
      >
        {icon}
        <MdExpandMore className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-pf-surface" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={`${id}-options`}
          role="group"
          aria-label={`${label} options`}
          className="absolute right-0 top-full z-50 mt-2 min-w-44 rounded-xl border border-pf-border bg-pf-bg/95 p-1 shadow-[var(--pf-card-shadow-hover)] backdrop-blur-md"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={option.value === value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
              className={`flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                option.value === value
                  ? "bg-pf-accent-soft font-semibold text-pf-accent"
                  : "text-pf-text hover:bg-pf-bg-alt"
              }`}
            >
              {option.label}
              {option.value === value && <MdCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function getDiscountRatio(service: IService): number {
  const actual = Number(service.priceActual);
  const discounted = Number(service.priceDiscounted);
  if (!actual || !discounted || actual <= discounted) return 0;
  return (actual - discounted) / actual;
}

function sortServices(list: IService[], sortBy: SortOption): IService[] {
  if (sortBy === "featured") return list;
  const copy = [...list];
  if (sortBy === "price-asc") {
    return copy.sort((a, b) => (a.priceDiscounted || 0) - (b.priceDiscounted || 0));
  }
  if (sortBy === "price-desc") {
    return copy.sort((a, b) => (b.priceDiscounted || 0) - (a.priceDiscounted || 0));
  }
  if (sortBy === "discount") {
    return copy.sort((a, b) => getDiscountRatio(b) - getDiscountRatio(a));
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

export default function ServicesClient({
  featuredServices,
  otherServices,
  isFiltering,
  filteredServices,
  categories = [],
}: ServicesClientProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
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

  const hasClientFilters = query.trim().length > 0 || selectedCategory !== "all" || sortBy !== "featured";

  const activeList = useMemo(() => {
    const q = query.toLowerCase().trim();
    const filtered = allServices.filter((s) => {
      if (!isFiltering && selectedCategory !== "all" && !matchesCategorySlug(s, selectedCategory)) {
        return false;
      }
      if (!q) return true;
      const cats = Array.isArray(s.category) ? s.category.join(" ") : s.category ?? "";
      const themes = Array.isArray(s.theme) ? s.theme.join(" ") : s.theme ?? "";
      return (
        s.title.toLowerCase().includes(q) ||
        cats.toLowerCase().includes(q) ||
        themes.toLowerCase().includes(q)
      );
    });
    return sortServices(filtered, sortBy);
  }, [allServices, isFiltering, selectedCategory, query, sortBy]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && query) setQuery("");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [query]);

  const clearClientFilters = () => {
    setQuery("");
    setSelectedCategory("all");
    setSortBy("featured");
  };

  const showUnifiedGrid = isFiltering || hasClientFilters;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-10 sm:pb-12">
      {/* ── Compact Filter & Search Toolbar ──────────────── */}
      <div className="sticky top-16 z-20 -mx-4 bg-pf-bg/92 backdrop-blur-md px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 border-b border-pf-border/70">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Search Input */}
          <div
            className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-pf-border bg-pf-surface px-3 transition-colors focus-within:border-pf-accent"
            id="services-search-bar"
          >
            <MdSearch className="h-4 w-4 shrink-0 text-pf-text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search setups or themes…"
              className="w-full bg-transparent text-sm text-pf-text outline-none placeholder:text-pf-text-muted"
              id="services-search-input"
              aria-label="Search decoration services"
              autoComplete="off"
            />
          </div>

          {categoryChips.length > 0 && (
            <ToolbarMenu
              id="services-category"
              label="Filter by category"
              value={selectedCategory}
              defaultValue="all"
              icon={<MdFilterList className="h-5 w-5" aria-hidden="true" />}
              onChange={setSelectedCategory}
              options={[
                { value: "all", label: "All categories" },
                ...categoryChips.map((category) => ({
                  value: category.key,
                  label: category.label,
                })),
              ]}
            />
          )}

          <ToolbarMenu
            id="services-sort"
            label="Sort services"
            value={sortBy}
            defaultValue="featured"
            icon={<MdSort className="h-5 w-5" aria-hidden="true" />}
            onChange={setSortBy}
            options={[
              { value: "featured", label: "Featured" },
              { value: "price-asc", label: "Price: Low to High" },
              { value: "price-desc", label: "Price: High to Low" },
              { value: "discount", label: "Highest Savings" },
            ]}
          />
        </div>
        {hasClientFilters && (
          <p aria-live="polite" className="mt-1.5 pl-1 text-[11px] font-medium text-pf-text-muted tabular-nums">
            {activeList.length} {activeList.length === 1 ? "match" : "matches"}
          </p>
        )}
      </div>

      {/* ── Results Grid ─────────────────────────────────── */}
      {showUnifiedGrid ? (
        activeList.length === 0 ? (
          <section className="py-10 text-center">
            <h2 className="text-lg font-bold text-pf-text">
              No matching packages found
            </h2>
            <p className="mt-1 text-sm text-pf-text-secondary">
              {query
                ? `No services matched "${query}". Try "birthday", "anniversary", or "Kolkata".`
                : "Try another category or reset your filters."}
            </p>
            <div className="mt-4 flex justify-center gap-2.5">
              {hasClientFilters ? (
                <button
                  type="button"
                  onClick={clearClientFilters}
                  className="rounded-lg bg-pf-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-pf-accent-hover"
                >
                  Reset Filters
                </button>
              ) : (
                <Link
                  href="/services"
                  className="rounded-lg bg-pf-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-pf-accent-hover"
                >
                  View All Services
                </Link>
              )}
            </div>
          </section>
        ) : (
          <section className="pt-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {activeList.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          </section>
        )
      ) : (
        <div className="space-y-7 pt-5">
          {featuredServices.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-pf-text-muted">
                Featured
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {featuredServices.map((service) => (
                  <ServiceCard key={service._id} service={service} />
                ))}
              </div>
            </section>
          )}

          {otherServices.length > 0 && (
            <section>
              {featuredServices.length > 0 && (
                <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-pf-text-muted">
                  All Services
                </h2>
              )}
              
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {otherServices.map((service) => (
                  <ServiceCard key={service._id} service={service} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
