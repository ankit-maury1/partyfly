"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { MdSearch } from "react-icons/md";
import Image from "next/image";

type SearchResult = {
  type: string;
  title: string;
  slug: string;
  imageUrl?: string;
};

const TYPE_LABEL: Record<string, string> = {
  service: "Service",
  category: "Category",
  theme: "Theme",
};

const POPULAR_TAGS = [
  "Birthday", "Anniversary", "Wedding",
  "Balloon", "Baby Shower", "Theme",
];

// ── Shared result thumbnail ───────────────────────────────
function ResultThumb({ r }: { r: SearchResult }) {
  if (r.imageUrl) {
    return (
      <span className="relative flex h-10 w-10 shrink-0 overflow-hidden rounded-xl">
        <Image
          src={r.imageUrl}
          alt={r.title}
          fill
          sizes="40px"
          className="object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      </span>
    );
  }
  return (
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
      style={{ background: "var(--pf-accent-soft)", color: "var(--pf-accent)" }}
    >
      <span className="h-3 w-3 rounded-full border-2 border-current" aria-hidden="true" />
    </span>
  );
}

// ── Results panel content (shared) ───────────────────────
function ResultsContent({
  results,
  loading,
  query,
  onSelect,
  onTagClick,
}: {
  results: SearchResult[];
  loading: boolean;
  query: string;
  onSelect: (r: SearchResult) => void;
  onTagClick?: (tag: string) => void;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10">
        <div
          className="h-5 w-5 animate-spin rounded-full border-2"
          style={{ borderColor: "var(--pf-accent)", borderTopColor: "transparent" }}
        />
        <span className="text-sm" style={{ color: "var(--pf-text-muted)" }}>Searching…</span>
      </div>
    );
  }

  if (results.length > 0) {
    return (
      <div className="max-h-[400px] overflow-y-auto">
        {results.map((r, i) => (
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
            <ResultThumb r={r} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold" style={{ color: "var(--pf-text)" }}>
                {r.title}
              </p>
              <p className="text-xs" style={{ color: "var(--pf-text-muted)" }}>
                {TYPE_LABEL[r.type] || r.type}
              </p>
            </div>
            <svg
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--pf-text-muted)" }}
              fill="none" viewBox="0 0 24 24"
              stroke="currentColor" strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ))}
      </div>
    );
  }

  if (query.trim()) {
    return (
      <div className="flex flex-col items-center px-4 py-10 text-center">
        <span className="mb-3 h-8 w-8 rounded-full border-4 border-(--pf-accent) border-r-transparent" aria-hidden="true" />
        <p className="text-sm font-semibold" style={{ color: "var(--pf-text)" }}>
          No results for &ldquo;{query}&rdquo;
        </p>
        <p className="mt-1 text-xs" style={{ color: "var(--pf-text-muted)" }}>
          Try: birthday, balloon, anniversary…
        </p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <p
        className="mb-3 text-[10px] font-bold uppercase tracking-widest"
        style={{ color: "var(--pf-text-muted)" }}
      >
        Popular Searches
      </p>
      <div className="flex flex-wrap gap-2">
        {POPULAR_TAGS.map((tag) => (
          <button
            key={tag}
            onClick={() =>
              onTagClick
                ? onTagClick(tag)
                : onSelect({ type: "search", title: tag, slug: tag })
            }
            className="rounded-full px-3.5 py-1.5 text-xs font-medium transition-all active:scale-95"
            style={{ background: "var(--pf-accent-soft)", color: "var(--pf-accent)" }}
          >
            {tag}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Mobile Full-Screen Search Overlay ────────────────────
export function MobileSearchOverlay({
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
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setLoading(false); return; }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const tid = setTimeout(() => ctrl.abort(), 5000);
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
      clearTimeout(tid);
      if (!res.ok) throw new Error("search failed");
      const data = await res.json();
      setResults(data.results || []);
    } catch (e: any) {
      clearTimeout(tid);
      if (e?.name !== "AbortError") setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(query), 1500);
    return () => clearTimeout(t);
  }, [query, search]);

  const handleSelect = (r: SearchResult) => {
    onClose();
    setQuery("");
    setResults([]);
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
      {/* Top search bar */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{
          borderBottom: "1px solid var(--pf-border)",
          background: "var(--pf-header-bg)",
          backdropFilter: "blur(20px)",
        }}
      >
        <MdSearch className="h-5 w-5 shrink-0" style={{ color: "var(--pf-accent)" }} />
        {/* Single-border input: no extra box-shadow or border on the input itself */}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search services, themes…"
          className="flex-1 bg-transparent text-sm outline-none placeholder:opacity-50"
          style={{ color: "var(--pf-text)", border: "none", boxShadow: "none" }}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            style={{ background: "var(--pf-surface)", color: "var(--pf-text-muted)" }}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        <button
          onClick={onClose}
          className="ml-1 text-sm font-semibold"
          style={{ color: "var(--pf-accent)" }}
        >
          Cancel
        </button>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        <ResultsContent
          results={results}
          loading={loading}
          query={query}
          onSelect={handleSelect}
          onTagClick={(tag) => setQuery(tag)}
        />
      </div>
    </div>
  );
}

// ── Desktop Inline Search ─────────────────────────────────
export function DesktopSearch() {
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
        abortRef.current?.abort();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const expand = () => {
    setExpanded(true);
    setShowDropdown(true);
    setTimeout(() => inputRef.current?.focus(), 350);
  };

  const collapse = () => {
    setExpanded(false);
    setShowDropdown(false);
    setQuery("");
    setResults([]);
    abortRef.current?.abort();
  };

  const search = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setLoading(false); return; }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const tid = setTimeout(() => ctrl.abort(), 5000);
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
      clearTimeout(tid);
      if (!res.ok) throw new Error("search failed");
      const data = await res.json();
      setResults(data.results || []);
    } catch (e: any) {
      clearTimeout(tid);
      if (e?.name !== "AbortError") setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const t = setTimeout(() => search(query), 1500);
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
    <div ref={wrapperRef} className="relative hidden items-center md:flex">

      {/* ── Search pill ── */}
      {/*
        IMPORTANT: Only ONE border source — the inline style.
        The Tailwind "border" class is intentionally NOT used here
        to avoid the dual-border / double-box appearance.
      */}
      <div
        className="flex items-center overflow-hidden rounded-full transition-all"
        style={{
          width: expanded ? "280px" : "40px",
          transitionDuration: "360ms",
          transitionTimingFunction: "cubic-bezier(0.4,0,0.2,1)",
          border: expanded
            ? "1.5px solid var(--pf-accent)"
            : "1.5px solid var(--pf-border)",
          background: "var(--pf-surface)",
          boxShadow: expanded ? "0 0 0 3px var(--pf-accent-soft)" : "none",
        }}
      >
        {/* Search icon trigger */}
        <button
          onClick={expanded ? undefined : expand}
          className="flex h-9 w-9 shrink-0 items-center justify-center transition-colors"
          style={{ color: expanded ? "var(--pf-accent)" : "var(--pf-text-secondary)" }}
          aria-label="Open search"
          id="header-search-btn"
        >
          <MdSearch className="h-[18px] w-[18px]" />
        </button>

        {/* Text input — no border, no box-shadow, no outline */}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          placeholder="Search services, themes…"
          className="bg-transparent text-sm outline-none placeholder:opacity-50 transition-all"
          style={{
            opacity: expanded ? 1 : 0,
            width: expanded ? "100%" : "0",
            color: "var(--pf-text)",
            transitionDuration: "360ms",
            border: "none",
            boxShadow: "none",
          }}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          id="header-search-input"
        />

        {/* Clear / close button */}
        {expanded && (
          <button
            onClick={collapse}
            className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors"
            style={{ color: "var(--pf-text-muted)", background: "var(--pf-surface-hover)" }}
            aria-label="Close search"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* ── Dropdown ── positioned relative to the wrapper, not the pill */}
      {expanded && showDropdown && (
        <div
          className="absolute right-0 top-[calc(100%+10px)] z-[200] w-[380px] overflow-hidden rounded-2xl"
          style={{
            background: "var(--pf-bg)",
            border: "1px solid var(--pf-border)",
            boxShadow: "0 24px 64px rgba(0,0,0,0.22), 0 0 0 1px var(--pf-border)",
          }}
        >
          <ResultsContent
            results={results}
            loading={loading}
            query={query}
            onSelect={handleSelect}
            onTagClick={(tag) => { setQuery(tag); setShowDropdown(true); }}
          />
        </div>
      )}
    </div>
  );
}
