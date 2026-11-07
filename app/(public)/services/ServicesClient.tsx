"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { MdSearch } from "react-icons/md";
import Link from "next/link";
import ServiceCard from "@/components/ui/service-card";
import type { IService } from "@/types";

interface ServicesClientProps {
  featuredServices: IService[];
  otherServices: IService[];
  isFiltering: boolean;
  filteredServices: IService[];
}

export default function ServicesClient({
  featuredServices,
  otherServices,
  isFiltering,
  filteredServices,
}: ServicesClientProps) {
  const [query, setQuery] = useState("");
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Client-side search across all services
  const allServices = useMemo(
    () => (isFiltering ? filteredServices : [...featuredServices, ...otherServices]),
    [isFiltering, filteredServices, featuredServices, otherServices]
  );

  const searchResults = useMemo(() => {
    if (!query.trim()) return null;
    const q = query.toLowerCase().trim();
    return allServices.filter((s) => {
      const cats = Array.isArray(s.category)
        ? s.category.join(" ")
        : s.category ?? "";
      const themes = Array.isArray(s.theme) ? s.theme.join(" ") : s.theme ?? "";
      return (
        s.title.toLowerCase().includes(q) ||
        cats.toLowerCase().includes(q) ||
        themes.toLowerCase().includes(q) ||
        (s.description ?? "").toLowerCase().includes(q) ||
        (s.location ?? "").toLowerCase().includes(q)
      );
    });
  }, [query, allServices]);

  // Quick-clear on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuery("");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const showSearch = searchResults !== null;
  const noResults = showSearch && searchResults.length === 0;

  return (
    <>
      {!isOnline && (
        <div className="mx-5 mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-center text-sm text-amber-700 dark:text-amber-400 sm:mx-8 lg:mx-12" role="status">
          You are offline. Search still works with the services already loaded.
        </div>
      )}
      {/* ── Services Search Bar ─────────────────────────────── */}
      <div className="px-5 pb-6 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div
            className="flex items-center gap-3 rounded-2xl border px-4 py-3 transition-all focus-within:border-[var(--pf-accent)] focus-within:shadow-lg"
            style={{
              border: "1.5px solid var(--pf-border)",
              background: "var(--pf-surface)",
            }}
            id="services-search-bar"
          >
            <MdSearch
              className="h-5 w-5 shrink-0"
              style={{ color: "var(--pf-accent)" }}
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services, categories, themes, location…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:opacity-40"
              style={{ color: "var(--pf-text)" }}
              id="services-search-input"
              autoComplete="off"
            />
            {query && (
              <button
                onClick={() => { setQuery(""); inputRef.current?.focus(); }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors"
                style={{
                  background: "var(--pf-surface-hover)",
                  color: "var(--pf-text-muted)",
                }}
                aria-label="Clear search"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Search meta: results count */}
          {showSearch && (
            <p className="mt-2 px-1 text-xs" style={{ color: "var(--pf-text-muted)" }}>
              {noResults
                ? `No services found for "${query}"`
                : `${searchResults.length} service${searchResults.length !== 1 ? "s" : ""} found for "${query}"`}
            </p>
          )}
        </div>
      </div>

      {/* ── Search Results (Flipkart-style grid) ──────────── */}
      {showSearch ? (
        noResults ? (
          <section className="px-5 py-12 text-center sm:px-8 lg:px-12">
            <div className="mx-auto max-w-md">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-(--pf-accent-soft) text-(--pf-accent)" aria-hidden="true">
                <MdSearch className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-xl font-bold" style={{ color: "var(--pf-text)" }}>
                No services found
              </h2>
              <p className="mt-2 text-sm" style={{ color: "var(--pf-text-secondary)" }}>
                Try searching for &ldquo;birthday&rdquo;, &ldquo;balloon&rdquo;, or &ldquo;Kolkata&rdquo;
              </p>
              <button
                onClick={() => setQuery("")}
                className="pf-btn pf-btn-primary mt-5 rounded-full px-5 py-2 text-sm"
              >
                Clear Search
              </button>
            </div>
          </section>
        ) : (
          <section className="px-5 pt-2 pb-12 sm:px-8 lg:px-12">
            <div className="mx-auto max-w-7xl">
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                {searchResults.map((service) => (
                  <ServiceCard key={service._id} service={service} />
                ))}
              </div>
            </div>
          </section>
        )
      ) : isFiltering ? (
        /* FILTERED RESULTS (URL params) */
        filteredServices.length === 0 ? (
          <section className="px-5 py-12 text-center sm:px-8 lg:px-12">
            <h2 className="text-xl font-bold" style={{ color: "var(--pf-text)" }}>No services match these filters</h2>
            <p className="mt-2 text-sm" style={{ color: "var(--pf-text-secondary)" }}>Try another category or theme.</p>
            <Link href="/services" className="pf-btn pf-btn-primary mt-5 inline-block rounded-full px-5 py-2 text-sm">View all services</Link>
          </section>
        ) : <section className="px-5 pt-6 pb-12 sm:px-8 sm:pt-8 lg:px-12">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
              {filteredServices.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          </div>
        </section>
      ) : (
        /* ALL SERVICES (FEATURED + OTHER) */
        <div className="space-y-12 pb-16">
          {featuredServices.length > 0 && (
            <section className="px-5 pt-6 sm:px-8 lg:px-12">
              <div className="mx-auto max-w-7xl">
                <div className="mb-6 flex items-center gap-3 sm:mb-8">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/15">
                    <svg className="h-3.5 w-3.5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </span>
                  <h2 className="text-base font-bold sm:text-lg" style={{ color: "var(--pf-text)" }}>
                    Featured Services
                  </h2>
                </div>
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                  {featuredServices.map((service) => (
                    <ServiceCard key={service._id} service={service} />
                  ))}
                </div>
              </div>
            </section>
          )}

          {otherServices.length > 0 && (
            <section className="px-5 pt-6 sm:px-8 lg:px-12">
              <div className="mx-auto max-w-7xl">
                <div className="mb-6 flex items-center gap-3 sm:mb-8">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-fuchsia-500/15">
                    <svg className="h-3.5 w-3.5 text-fuchsia-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                    </svg>
                  </span>
                  <h2 className="text-base font-bold sm:text-lg" style={{ color: "var(--pf-text)" }}>
                    All Services
                  </h2>
                </div>
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                  {otherServices.map((service) => (
                    <ServiceCard key={service._id} service={service} />
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
