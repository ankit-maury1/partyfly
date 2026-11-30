"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { MdSearch } from "react-icons/md";
import ThemeToggle from "./theme-toggle";
import HamburgerMenu from "./hamburger-menu";
import { getWhatsAppUrl, navLinks } from "@/config/site-config";
import type { ISiteConfig } from "@/types";

// Lazy-load the search components — they're heavy and not needed on initial paint
const DesktopSearch = dynamic(
  () => import("./header-search").then((m) => m.DesktopSearch),
  { ssr: false, loading: () => <div className="hidden md:block w-10 h-9" /> }
);
const MobileSearchOverlay = dynamic(
  () => import("./header-search").then((m) => m.MobileSearchOverlay),
  { ssr: false }
);

// ── Main Header ───────────────────────────────────────────
export default function Header({ config }: { config?: ISiteConfig | null }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Themes Dropdown State
  const [themesDropdownOpen, setThemesDropdownOpen] = useState(false);
  const themesDropdownRef = useRef<HTMLDivElement>(null);
  const leaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menus on route change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
    setMobileSearchOpen(false);
    setThemesDropdownOpen(false);
  }, [pathname]);

  // Click outside to close themes dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        themesDropdownRef.current &&
        !themesDropdownRef.current.contains(e.target as Node)
      ) {
        setThemesDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setThemesDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleMouseEnter = () => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
    setThemesDropdownOpen(true);
  };

  const handleMouseLeave = () => {
    leaveTimeoutRef.current = setTimeout(() => {
      setThemesDropdownOpen(false);
    }, 150);
  };

  const handleThemeOptionClick = (gender: "girl" | "boy") => {
    setThemesDropdownOpen(false);
    if (pathname === "/themes") {
      window.dispatchEvent(
        new CustomEvent("partyfly:set-kids-theme-gender", { detail: gender })
      );
      window.history.replaceState(null, "", `/themes?gender=${gender}#kids-themes`);
      const el = document.getElementById("kids-themes");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <>
      {/* Mobile full-screen search overlay — loaded lazily */}
      <MobileSearchOverlay
        isOpen={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
      />

      <header
        id="site-header"
        className={`fixed top-0 left-0 right-0 z-50
                    transition-all duration-500
                    ${scrolled
            ? "bg-[var(--pf-header-bg)] backdrop-blur-2xl border-b border-[var(--pf-header-border)] shadow-sm"
            : "bg-transparent"
          }`}
      >
        <div className="mobile-safe-top mx-auto flex min-h-16 max-w-7xl items-center justify-between px-4 pb-1 sm:min-h-[72px] sm:px-8 lg:px-12">
          {/* ── Logo & City Selector ──────────────────────── */}
          <div className="flex items-center gap-3">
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

            {/* CherishX-style City indicator pill */}
            <div className="hidden lg:flex items-center gap-1.5 rounded-full border border-pf-border bg-pf-surface/80 px-2.5 py-1 text-xs font-semibold text-pf-text shadow-xs">
              <svg className="h-3.5 w-3.5 text-pf-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>Kolkata</span>
              <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </div>
          </div>

          {/* ── Desktop Nav ─────────────────────────────────── */}
          <nav className="hidden items-center gap-1 md:flex" id="desktop-nav">
            {navLinks.map((link: { href: string; label: string }) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href) && link.href !== "/contact";

              // Special handling for "Themes" with hover dropdown & clickable arrow
              if (link.href === "/themes") {
                return (
                  <div
                    key={link.href}
                    ref={themesDropdownRef}
                    className="relative flex items-center group"
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setThemesDropdownOpen(false)}
                      className={`relative rounded-l-lg py-2 pl-3.5 pr-1 text-sm font-medium
                                  transition-all duration-300
                                  ${isActive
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

                    {/* Dropdown Arrow Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setThemesDropdownOpen((prev) => !prev);
                      }}
                      aria-expanded={themesDropdownOpen}
                      aria-haspopup="true"
                      aria-label="Toggle themes dropdown"
                      className={`flex h-8 w-6 items-center justify-center rounded-r-lg pr-1 text-sm transition-all duration-300
                                  ${isActive
                          ? "text-pf-accent"
                          : "text-pf-text-secondary hover:text-(--pf-text) hover:bg-pf-surface-hover"
                        }`}
                    >
                      <svg
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${themesDropdownOpen ? "rotate-180" : ""
                          }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {/* Floating Dropdown Card */}
                    <div
                      className={`absolute top-full left-0 mt-2 w-56 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-2 shadow-2xl backdrop-blur-2xl transition-all duration-200 z-50
                                  ${themesDropdownOpen
                          ? "opacity-100 scale-100 pointer-events-auto visible translate-y-0"
                          : "opacity-0 scale-95 pointer-events-none invisible -translate-y-1"
                        }`}
                      role="menu"
                      aria-orientation="vertical"
                    >
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
                        Kids Themes
                      </div>

                      {/* Girl Option */}
                      <Link
                        href="/themes?gender=girl#kids-themes"
                        onClick={() => handleThemeOptionClick("girl")}
                        role="menuitem"
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-200 hover:bg-pink-500/10 group/item"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-pink-500/15 text-pink-500 transition-transform group-hover/item:scale-110">
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M5 16L3 7l6 4 3-6 3 6 6-4-2 9H5z" />
                          </svg>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-[var(--pf-text)] group-hover/item:text-pink-500">
                            Girl
                          </span>
                          <span className="text-[11px] text-[var(--pf-text-secondary)]">
                            Princess, fashion &amp; fairy
                          </span>
                        </div>
                      </Link>

                      {/* Boy Option */}
                      <Link
                        href="/themes?gender=boy#kids-themes"
                        onClick={() => handleThemeOptionClick("boy")}
                        role="menuitem"
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-200 hover:bg-sky-500/10 group/item"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500 transition-transform group-hover/item:scale-110">
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-[var(--pf-text)] group-hover/item:text-sky-500">
                            Boy
                          </span>
                          <span className="text-[11px] text-[var(--pf-text-secondary)]">
                            Superhero, Jungle &amp; space
                          </span>
                        </div>
                      </Link>
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative rounded-lg px-4 py-2 text-sm font-medium
                              transition-all duration-300
                              ${isActive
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
            {/* Desktop expandable search — lazy loaded */}
            <DesktopSearch />

            {/* Mobile search icon */}
            <button
              onClick={() => setMobileSearchOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] transition-all duration-300 hover:bg-pf-surface-hover md:hidden"
              aria-label="Open search"
              id="mobile-search-btn"
              style={{ color: "var(--pf-text-secondary)" }}
            >
              <MdSearch className="h-[18px] w-[18px]" />
            </button>

            <ThemeToggle />

            {/* Mobile hamburger menu toggle */}
            <button
              onClick={() => setMenuOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] transition-all duration-300 hover:bg-pf-surface-hover md:hidden"
              aria-label="Open navigation menu"
              id="mobile-menu-btn"
              style={{ color: "var(--pf-text-secondary)" }}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* CTA — Desktop only */}
            <a
              href={getWhatsAppUrl(config) || "#"}
              target="_blank"
              rel="noopener noreferrer"
              id="header-cta"
              className="hidden items-center gap-2 rounded-full
                         bg-linear-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)]
                         px-4 py-2 text-xs font-bold text-white
                         shadow-lg shadow-[var(--pf-accent-glow)]
                         transition-all duration-300
                         hover:brightness-110 hover:shadow-xl
                         active:scale-95 md:inline-flex"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      {/* Slide-out menu for mobile */}
      <HamburgerMenu
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        navLinks={navLinks}
        currentPath={pathname}
        config={config}
      />
    </>
  );
}
