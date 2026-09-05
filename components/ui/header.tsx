"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import ThemeToggle from "./theme-toggle";
import HamburgerMenu from "./hamburger-menu";
import { getWhatsAppUrl, navLinks } from "@/config/site-config";
import type { ISiteConfig } from "@/types";

// ── Search Result Types ──────────────────────────────────
type SearchResult = { type: string; title: string; slug: string };

// ── Flipkart-style Results Dropdown ─────────────────────
function SearchDropdown({
  results,
  loading,
  query,
  onSelect,
  onClose,
}: {
  results: SearchResult[];
  loading: boolean;
  query: string;
  onSelect: (r: SearchResult) => void;
  onClose: () => void;
}) {
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    if (!acc[r.type]) acc[r.type] = [];
    acc[r.type].push(r);
    return acc;
  }, {});

  const typeLabel: Record<string, string> = {
    service: "Services",
    category: "Categories",
    theme: "Themes",
  };
  const typeEmoji: Record<string, string> = {
    service: "🎉",
    category: "📂",
    theme: "✨",
  };

  return (
    <div
      className="absolute top-[calc(100%+8px)] right-0 z-[90] w-[360px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl shadow-2xl"
      style={{
        background: "var(--pf-bg)",
        border: "1px solid var(--pf-border)",
        boxShadow:
          "0 20px 60px rgba(0,0,0,0.35), 0 0 0 1px var(--pf-border)",
      }}
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8">
          <div
            className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent"
            style={{ borderColor: "var(--pf-accent)", borderTopColor: "transparent" }}
          />
          <span className="text-sm" style={{ color: "var(--pf-text-muted)" }}>
            Searching…
          </span>
        </div>
      ) : results.length > 0 ? (
        <div className="max-h-[420px] overflow-y-auto">
          {Object.entries(grouped).map(([type, items]) => (
            <div key={type}>
              <div
                className="sticky top-0 px-4 py-2 text-[10px] font-bold uppercase tracking-widest"
                style={{
                  background: "var(--pf-surface)",
                  color: "var(--pf-text-muted)",
                  borderBottom: "1px solid var(--pf-border)",
                }}
              >
                {typeLabel[type] || type}
              </div>
              {items.map((r, i) => (
                <button
                  key={`${r.type}-${r.slug}-${i}`}
                  onClick={() => onSelect(r)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors"
                  style={{ borderBottom: "1px solid var(--pf-border)" }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--pf-surface-hover)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base"
                    style={{ background: "var(--pf-accent-soft)", color: "var(--pf-accent)" }}
                  >
                    {typeEmoji[r.type] || "🔍"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-semibold"
                      style={{ color: "var(--pf-text)" }}
                    >
                      {r.title}
                    </p>
                    <p
                      className="text-xs capitalize"
                      style={{ color: "var(--pf-text-muted)" }}
                    >
                      {typeLabel[r.type] || r.type}
                    </p>
                  </div>
                  <svg
                    className="h-4 w-4 shrink-0"
                    style={{ color: "var(--pf-text-muted)" }}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : query.trim() ? (
        <div className="flex flex-col items-center py-10 px-4 text-center">
          <span className="text-4xl mb-3">🔍</span>
          <p className="text-sm font-semibold" style={{ color: "var(--pf-text)" }}>
            No results for &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--pf-text-muted)" }}>
            Try: birthday, balloon, anniversary…
          </p>
        </div>
      ) : (
        <div className="p-4">
          <p
            className="mb-3 text-[10px] font-bold uppercase tracking-widest"
            style={{ color: "var(--pf-text-muted)" }}
          >
            Popular Searches
          </p>
          <div className="flex flex-wrap gap-2">
            {["Birthday", "Anniversary", "Wedding", "Balloon", "Baby Shower", "Theme"].map(
              (tag) => (
                <button
                  key={tag}
                  onClick={() => onSelect({ type: "search", title: tag, slug: tag })}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
                  style={{ background: "var(--pf-accent-soft)", color: "var(--pf-accent)" }}
                >
                  {tag}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Mobile Full-Screen Search Overlay ────────────────────
function MobileSearchOverlay({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      setQuery("");
      setResults([]);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error("search failed");
      const data = await res.json();
      setResults(data.results || []);
    } catch (e: any) {
      clearTimeout(timeoutId);
      if (e?.name !== "AbortError") setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(query), 300);
    return () => clearTimeout(t);
  }, [query, search]);

  const handleSelect = (r: SearchResult) => {
    onClose();
    if (r.type === "service") router.push(`/services/${r.slug}`);
    else if (r.type === "category") router.push(`/services?category=${r.slug}`);
    else if (r.type === "theme") router.push(`/services?theme=${r.slug}`);
    else router.push(`/services?q=${encodeURIComponent(r.title)}`);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col md:hidden"
      style={{ background: "var(--pf-bg)" }}
    >
      {/* Search Bar */}
      <div
        className="flex items-center gap-3 px-4 py-3.5"
        style={{
          borderBottom: "1px solid var(--pf-border)",
          background: "var(--pf-header-bg)",
          backdropFilter: "blur(20px)",
        }}
      >
        <svg
          className="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          style={{ color: "var(--pf-accent)" }}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z"
          />
        </svg>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search services, categories, themes…"
          className="flex-1 bg-transparent text-sm outline-none placeholder:opacity-50"
          style={{ color: "var(--pf-text)" }}
          autoComplete="off"
        />
        <button
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors"
          style={{ background: "var(--pf-surface)", color: "var(--pf-text-muted)" }}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-t-transparent"
              style={{ borderColor: "var(--pf-accent)", borderTopColor: "transparent" }}
            />
          </div>
        ) : results.length > 0 ? (
          <ul className="p-3">
            {results.map((r, i) => (
              <li key={`${r.type}-${r.slug}-${i}`}>
                <button
                  onClick={() => handleSelect(r)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-3.5 text-left transition-colors active:scale-[0.98]"
                  style={{ borderBottom: "1px solid var(--pf-border)" }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--pf-surface-hover)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                    style={{ background: "var(--pf-accent-soft)", color: "var(--pf-accent)" }}
                  >
                    {r.type === "service" ? "🎉" : r.type === "category" ? "📂" : "✨"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold" style={{ color: "var(--pf-text)" }}>
                      {r.title}
                    </p>
                    <p className="text-xs capitalize" style={{ color: "var(--pf-text-muted)" }}>
                      {r.type}
                    </p>
                  </div>
                  <svg
                    className="h-4 w-4 shrink-0"
                    style={{ color: "var(--pf-text-muted)" }}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        ) : query.trim() ? (
          <div className="flex flex-col items-center py-16 px-4 text-center">
            <span className="text-5xl mb-4">🔍</span>
            <p className="text-base font-bold" style={{ color: "var(--pf-text)" }}>
              No results for &ldquo;{query}&rdquo;
            </p>
            <p className="mt-2 text-sm" style={{ color: "var(--pf-text-muted)" }}>
              Try a different keyword
            </p>
          </div>
        ) : (
          <div className="p-5">
            <p
              className="mb-4 text-xs font-bold uppercase tracking-widest"
              style={{ color: "var(--pf-text-muted)" }}
            >
              Popular Searches
            </p>
            <div className="flex flex-wrap gap-2.5">
              {[
                "Birthday",
                "Anniversary",
                "Wedding",
                "Balloon",
                "Baby Shower",
                "Theme Decor",
                "Engagement",
              ].map((tag) => (
                <button
                  key={tag}
                  onClick={() => setQuery(tag)}
                  className="rounded-full px-4 py-2 text-sm font-medium transition-all active:scale-95"
                  style={{ background: "var(--pf-accent-soft)", color: "var(--pf-accent)" }}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Desktop Inline Search ─────────────────────────────────
function DesktopSearch() {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const abortRef = useRef<AbortController | null>(null);

  // Collapse on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setExpanded(false);
        setShowDropdown(false);
        setQuery("");
        setResults([]);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const expand = () => {
    setExpanded(true);
    setShowDropdown(true);
    setTimeout(() => inputRef.current?.focus(), 420);
  };

  const collapse = () => {
    setExpanded(false);
    setShowDropdown(false);
    setQuery("");
    setResults([]);
  };

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error("search failed");
      const data = await res.json();
      setResults(data.results || []);
    } catch (e: any) {
      clearTimeout(timeoutId);
      if (e?.name !== "AbortError") setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (expanded) search(query);
    }, 300);
    return () => clearTimeout(t);
  }, [query, search, expanded]);

  const handleSelect = (r: SearchResult) => {
    collapse();
    if (r.type === "service") router.push(`/services/${r.slug}`);
    else if (r.type === "category") router.push(`/services?category=${r.slug}`);
    else if (r.type === "theme") router.push(`/services?theme=${r.slug}`);
    else router.push(`/services?q=${encodeURIComponent(r.title)}`);
  };

  return (
    <div ref={wrapperRef} className="relative hidden md:flex items-center">
      {/* Input group — expands on click */}
      <div
        className="flex items-center overflow-hidden rounded-full border transition-all"
        style={{
          width: expanded ? "280px" : "40px",
          transitionDuration: "400ms",
          transitionTimingFunction: "cubic-bezier(0.4,0,0.2,1)",
          border: expanded
            ? "1.5px solid var(--pf-accent)"
            : "1.5px solid var(--pf-border)",
          background: expanded ? "var(--pf-surface)" : "var(--pf-surface)",
          boxShadow: expanded ? "0 0 0 3px var(--pf-accent-soft)" : "none",
        }}
      >
        {/* Search icon / button */}
        <button
          onClick={expanded ? undefined : expand}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors"
          style={{ color: expanded ? "var(--pf-accent)" : "var(--pf-text-secondary)" }}
          aria-label="Open search"
          id="header-search-btn"
        >
          <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z" />
          </svg>
        </button>

        {/* Input (only visible when expanded) */}
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          placeholder="Search services, themes…"
          style={{
            opacity: expanded ? 1 : 0,
            width: expanded ? "100%" : "0",
            color: "var(--pf-text)",
            transitionDuration: "400ms",
          }}
          className="bg-transparent pr-3 text-sm outline-none transition-all placeholder:opacity-50"
          autoComplete="off"
          id="header-search-input"
        />

        {/* Close button */}
        {expanded && (
          <button
            onClick={collapse}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full mr-1 transition-colors"
            style={{ color: "var(--pf-text-muted)", background: "var(--pf-surface-hover)" }}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Flipkart-style dropdown */}
      {expanded && showDropdown && (
        <SearchDropdown
          results={results}
          loading={loading}
          query={query}
          onSelect={handleSelect}
          onClose={collapse}
        />
      )}
    </div>
  );
}

// ── Main Header ───────────────────────────────────────────
export default function Header({ config }: { config?: ISiteConfig | any }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menu on route change
  useEffect(() => {
    setMenuOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  return (
    <>
      {/* Mobile full-screen search overlay */}
      <MobileSearchOverlay
        isOpen={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
      />

      <header
        id="site-header"
        className={`fixed top-0 left-0 right-0 z-50
                    transition-all duration-500
                    ${
                      scrolled
                        ? "bg-[var(--pf-header-bg)] backdrop-blur-2xl border-b border-[var(--pf-header-border)] shadow-sm"
                        : "bg-transparent"
                    }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:h-[72px] sm:px-8 lg:px-12">
          {/* ── Logo ────────────────────────────────────────── */}
          <Link
            href="/"
            id="site-logo"
            className="flex items-center gap-2 text-xl font-extrabold tracking-tight
                       transition-opacity duration-300 hover:opacity-80 sm:text-2xl"
          >
            <Image
              src="/logo.png"
              alt="PartyFly Logo"
              width={36}
              height={36}
              priority
              className="h-8 w-8 sm:h-9 sm:w-9 object-contain rounded-full shadow-sm"
            />
            <span>
              Party
              <span className="bg-linear-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)] bg-clip-text text-transparent">
                Fly
              </span>
            </span>
          </Link>

          {/* ── Desktop Nav ─────────────────────────────────── */}
          <nav className="hidden items-center gap-1 md:flex" id="desktop-nav">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href) && link.href !== "#contact";
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative rounded-lg px-4 py-2 text-sm font-medium
                              transition-all duration-300
                              ${
                                isActive
                                  ? "text-pf-accent"
                                  : "text-pf-text-secondary hover:text-(--pf-text) hover:bg-pf-surface-hover"
                              }`}
                >
                  {link.label}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full
                                 bg-linear-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* ── Right Actions ───────────────────────────────── */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Desktop expandable search — left of theme toggle */}
            <DesktopSearch />

            {/* Mobile search icon */}
            <button
              onClick={() => setMobileSearchOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] transition-all duration-300 hover:bg-pf-surface-hover md:hidden"
              aria-label="Open search"
              id="mobile-search-btn"
              style={{ color: "var(--pf-text-secondary)" }}
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </button>

            <ThemeToggle />

            {/* CTA — Desktop only */}
            <a
              href={getWhatsAppUrl(config) || "#"}
              target="_blank"
              rel="noopener noreferrer"
              id="header-cta"
              className="hidden items-center gap-2 rounded-full
                         bg-linear-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)]
                         px-5 py-2.5 text-sm font-bold text-white
                         shadow-lg shadow-[var(--pf-accent-glow)]
                         transition-all duration-300
                         hover:brightness-110 hover:shadow-xl
                         active:scale-95 md:inline-flex"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              Book Now
            </a>
          </div>
        </div>
      </header>

      {/* Desktop slide-out menu (desktop only, bottom nav handles mobile) */}
      <div className="hidden md:block">
        <HamburgerMenu
          isOpen={menuOpen}
          onClose={() => setMenuOpen(false)}
          navLinks={navLinks}
          currentPath={pathname}
          config={config}
        />
      </div>
    </>
  );
}
