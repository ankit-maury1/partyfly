"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { getWhatsAppUrl } from "@/config/site-config";

// ── Nav Icons ────────────────────────────────────────────
function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  );
}
function SearchIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  );
}
function ThemesIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  );
}
function ContactIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  );
}

// ── Search Modal ─────────────────────────────────────────
function SearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ type: string; title: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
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
    // Cancel in-flight request
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: abortRef.current.signal,
      });
      if (!res.ok) throw new Error("search failed");
      const data = await res.json();
      setResults(data.results || []);
    } catch (e: any) {
      if (e?.name !== "AbortError") setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(query), 320);
    return () => clearTimeout(t);
  }, [query, search]);

  const handleSelect = (r: { type: string; slug: string }) => {
    onClose();
    if (r.type === "service") router.push(`/services/${r.slug}`);
    else if (r.type === "category") router.push(`/services?category=${r.slug}`);
    else if (r.type === "theme") router.push(`/services?theme=${r.slug}`);
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[80] flex flex-col md:hidden">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      <div className="relative z-10 mx-3 mt-16 rounded-3xl overflow-hidden shadow-2xl"
        style={{ background: "var(--pf-bg)", border: "1px solid var(--pf-border)" }}>
        <div className="flex items-center gap-3 px-4 py-3.5 border-b" style={{ borderColor: "var(--pf-border)" }}>
          <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ color: "var(--pf-accent)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input ref={inputRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search birthday, balloon, theme..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--pf-text-muted)]"
            style={{ color: "var(--pf-text)" }} autoComplete="off" />
          <button onClick={onClose} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            style={{ background: "var(--pf-surface)", color: "var(--pf-text-muted)" }}>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="max-h-[65vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="h-6 w-6 rounded-full border-2 border-[var(--pf-accent)] border-t-transparent animate-spin" />
            </div>
          ) : results.length > 0 ? (
            <ul className="p-2">
              {results.map((r, i) => (
                <li key={i}>
                  <button onClick={() => handleSelect(r)}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-[var(--pf-surface)] active:scale-[0.98]">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base"
                      style={{ background: "var(--pf-accent-soft)", color: "var(--pf-accent)" }}>
                      {r.type === "service" ? "🎉" : r.type === "category" ? "📂" : "✨"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold" style={{ color: "var(--pf-text)" }}>{r.title}</p>
                      <p className="text-xs capitalize" style={{ color: "var(--pf-text-muted)" }}>{r.type}</p>
                    </div>
                    <svg className="h-4 w-4 shrink-0" style={{ color: "var(--pf-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          ) : query.trim() ? (
            <div className="flex flex-col items-center py-10 px-4 text-center">
              <span className="text-3xl mb-3">🔍</span>
              <p className="text-sm font-medium" style={{ color: "var(--pf-text)" }}>No results for "{query}"</p>
              <p className="mt-1 text-xs" style={{ color: "var(--pf-text-muted)" }}>Try a different keyword</p>
            </div>
          ) : (
            <div className="p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--pf-text-muted)" }}>Popular Searches</p>
              <div className="flex flex-wrap gap-2">
                {["Birthday", "Anniversary", "Wedding", "Balloon", "Baby Shower", "Theme Decor", "Engagement"].map((tag) => (
                  <button key={tag} onClick={() => setQuery(tag)}
                    className="rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
                    style={{ background: "var(--pf-accent-soft)", color: "var(--pf-accent)" }}>
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Bottom Navigation Bar ────────────────────────────────
export default function BottomNav({ config }: { config: any }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);

  const navItems = [
    { id: "home",    label: "Home",    href: "/",        icon: HomeIcon },
    { id: "search",  label: "Search",  href: null,       icon: SearchIcon },
    { id: "themes",  label: "Themes",  href: "/themes",  icon: ThemesIcon },
    { id: "contact", label: "Contact", href: "/contact", icon: ContactIcon },
  ];

  const isActive = (item: typeof navItems[0]) => {
    if (item.id === "search") return searchOpen;
    if (!item.href) return false;
    return item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  };

  return (
    <>
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* WhatsApp bubble just above the nav bar */}
      <div className="fixed bottom-[68px] right-4 z-[60] md:hidden">
        <a href={getWhatsAppUrl(config)} target="_blank" rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="relative flex h-12 w-12 items-center justify-center rounded-full text-white transition-all duration-300 hover:scale-110 active:scale-95"
          style={{ background: "#25D366", boxShadow: "0 4px 16px rgba(37,211,102,0.45)" }}>
          <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-60 [animation:pulse-ring_2s_cubic-bezier(0.4,0,0.6,1)_infinite]" />
          <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-40 [animation:pulse-ring_2s_cubic-bezier(0.4,0,0.6,1)_1s_infinite]" />
          <svg className="relative z-10 h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </a>
      </div>

      {/* Bottom Navigation */}
      <nav id="bottom-nav" className="fixed bottom-0 left-0 right-0 z-[65] md:hidden"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
          background: "var(--pf-header-bg)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          borderTop: "1px solid var(--pf-border)",
          boxShadow: "0 -8px 32px rgba(0,0,0,0.15)",
        }}>
        <div className="flex items-stretch h-[62px]">
          {navItems.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;

            const handleClick = (e: React.MouseEvent) => {
              if (item.id === "search") { e.preventDefault(); setSearchOpen(true); }
            };

            const content = (
              <span className="flex flex-col items-center justify-center gap-0.5 w-full h-full relative">
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-8 rounded-b-full"
                    style={{ background: "linear-gradient(to right, var(--pf-gradient-start), var(--pf-gradient-end))" }} />
                )}
                <span className={`relative flex items-center justify-center transition-all duration-300 ${active ? "scale-110" : "scale-100"}`}
                  style={{ color: active ? "var(--pf-accent)" : "var(--pf-text-secondary)" }}>
                  <Icon active={active} />
                </span>
                <span className="text-[10px] font-semibold transition-all duration-300"
                  style={{ color: active ? "var(--pf-accent)" : "var(--pf-text-secondary)" }}>
                  {item.label}
                </span>
              </span>
            );

            if (item.href) {
              return (
                <Link key={item.id} href={item.href}
                  className="flex-1 flex items-center justify-center active:scale-95 transition-transform duration-150">
                  {content}
                </Link>
              );
            }
            return (
              <button key={item.id} onClick={handleClick}
                className="flex-1 flex items-center justify-center active:scale-95 transition-transform duration-150">
                {content}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
