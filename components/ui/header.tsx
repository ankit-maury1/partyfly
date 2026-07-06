"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import ThemeToggle from "./theme-toggle";
import HamburgerMenu from "./hamburger-menu";
import { getWhatsAppUrl, navLinks } from "@/config/site-config";
import { usePlatform } from "./capacitor-wrapper";

export default function Header({ config }: { config: any }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { isNative } = usePlatform();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <header
        id="site-header"
        className={`fixed top-0 left-0 right-0 z-50
                    transition-all duration-500
                    ${scrolled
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
          {!isNative && (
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
          )}

          {/* ── Right Actions ───────────────────────────────── */}
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />

            {!isNative && (
              <>
                {/* CTA — Desktop only */}
                <a
                  href={getWhatsAppUrl(config)}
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
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  Book Now
                </a>

                {/* Hamburger — Mobile only */}
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  id="hamburger-btn"
                  aria-label="Toggle navigation menu"
                  className="relative flex h-9 w-9 flex-col items-center justify-center gap-[5px]
                             rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)]
                             transition-all duration-300
                             hover:border-[var(--pf-border-hover)] hover:bg-pf-surface-hover
                             active:scale-90 md:hidden sm:h-10 sm:w-10"
                >
                  <span
                    className={`h-[2px] w-4 rounded-full bg-[var(--pf-text)] transition-all duration-300 sm:w-[18px]
                                ${menuOpen ? "translate-y-[7px] rotate-45" : ""}`}
                  />
                  <span
                    className={`h-[2px] w-4 rounded-full bg-[var(--pf-text)] transition-all duration-300 sm:w-[18px]
                                ${menuOpen ? "opacity-0 scale-0" : ""}`}
                  />
                  <span
                    className={`h-[2px] w-4 rounded-full bg-[var(--pf-text)] transition-all duration-300 sm:w-[18px]
                                ${menuOpen ? "-translate-y-[7px] -rotate-45" : ""}`}
                  />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {!isNative && (
        <HamburgerMenu
          isOpen={menuOpen}
          onClose={() => setMenuOpen(false)}
          navLinks={navLinks}
          currentPath={pathname}
          config={config}
        />
      )}
    </>
  );
}
