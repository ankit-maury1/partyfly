"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ThemeToggle from "./theme-toggle";
import { getWhatsAppUrl, getPhoneUrl, getPhoneDisplay } from "@/config/site-config";

interface HamburgerMenuProps {
  config: any;
  isOpen: boolean;
  onClose: () => void;
  navLinks: { label: string; href: string }[];
  currentPath: string;
}

export default function HamburgerMenu({
  isOpen,
  onClose,
  navLinks,
  currentPath,
  config,
}: HamburgerMenuProps) {
  const [themesExpanded, setThemesExpanded] = useState(false);

  // Lock body scroll when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      setThemesExpanded(false);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleGenderSelect = (gender: "girl" | "boy") => {
    onClose();
    if (currentPath === "/themes") {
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
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm
                    transition-opacity duration-300 md:hidden
                    ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={`fixed top-0 right-0 z-50 h-full w-[85%] max-w-sm
                    bg-(--pf-bg) border-l border-[var(--pf-border)]
                    shadow-2xl shadow-black/20
                    transition-transform duration-500 ease-out md:hidden
                    ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Close button */}
        <div className="flex h-16 items-center justify-end px-5 sm:h-[72px]">
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-full
                       border border-[var(--pf-border)] bg-[var(--pf-surface)]
                       transition-all duration-300
                       hover:bg-pf-surface-hover active:scale-90
                       sm:h-10 sm:w-10"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex flex-col gap-1 px-5 pt-4">
          {navLinks.map((link, i) => {
            const isActive =
              link.href === "/"
                ? currentPath === "/"
                : currentPath.startsWith(link.href) &&
                link.href !== "/contact";

            if (link.href === "/themes") {
              return (
                <div
                  key={link.href}
                  className="flex flex-col"
                  style={{
                    animationDelay: isOpen ? `${i * 60 + 100}ms` : "0ms",
                    opacity: isOpen ? 1 : 0,
                    transform: isOpen ? "translateX(0)" : "translateX(20px)",
                    transition: `opacity 0.3s ease ${i * 60 + 100}ms, transform 0.3s ease ${i * 60 + 100}ms`,
                  }}
                >
                  <div
                    className={`flex items-center justify-between rounded-xl px-4 py-3.5
                                text-base font-semibold transition-all duration-300
                                ${isActive
                        ? "bg-[var(--pf-accent-soft)] text-pf-accent"
                        : "text-pf-text-secondary hover:bg-pf-surface-hover hover:text-(--pf-text)"
                      }`}
                  >
                    <Link
                      href={link.href}
                      onClick={onClose}
                      className="flex-1 flex items-center gap-3"
                    >
                      {isActive && (
                        <span className="h-2 w-2 rounded-full bg-[var(--pf-accent)]" />
                      )}
                      {link.label}
                    </Link>

                    {/* Toggle Submenu Arrow */}
                    <button
                      type="button"
                      onClick={() => setThemesExpanded((prev) => !prev)}
                      aria-label="Toggle themes options"
                      className="p-1 -mr-1 rounded-lg text-pf-text-secondary hover:text-(--pf-text) transition-colors"
                    >
                      <svg
                        className={`h-4 w-4 transition-transform duration-200 ${themesExpanded ? "rotate-180" : ""
                          }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>

                  {/* Expanded Submenu */}
                  {themesExpanded && (
                    <div className="ml-4 mt-1 flex flex-col gap-1 border-l-2 border-[var(--pf-border)] pl-3">
                      <Link
                        href="/themes?gender=girl#kids-themes"
                        onClick={() => handleGenderSelect("girl")}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-pf-text-secondary hover:text-pink-500 hover:bg-pink-500/10 transition-colors"
                      >
                        <span className="h-2 w-2 rounded-full bg-pink-500" />
                        Girl Themes
                      </Link>
                      <Link
                        href="/themes?gender=boy#kids-themes"
                        onClick={() => handleGenderSelect("boy")}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-pf-text-secondary hover:text-sky-500 hover:bg-sky-500/10 transition-colors"
                      >
                        <span className="h-2 w-2 rounded-full bg-sky-500" />
                        Boy Themes
                      </Link>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-xl px-4 py-3.5
                            text-base font-semibold
                            transition-all duration-300
                            ${isActive
                    ? "bg-[var(--pf-accent-soft)] text-pf-accent"
                    : "text-pf-text-secondary hover:bg-pf-surface-hover hover:text-(--pf-text)"
                  }`}
                style={{
                  animationDelay: isOpen ? `${i * 60 + 100}ms` : "0ms",
                  opacity: isOpen ? 1 : 0,
                  transform: isOpen ? "translateX(0)" : "translateX(20px)",
                  transition: `opacity 0.3s ease ${i * 60 + 100}ms, transform 0.3s ease ${i * 60 + 100}ms`,
                }}
              >
                {isActive && (
                  <span className="h-2 w-2 rounded-full bg-[var(--pf-accent)]" />
                )}
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="mx-5 my-5 h-px bg-pf-border" />

        {/* Appearance Toggle (moved out of mobile header for cleaner UX) */}
        <div className="px-5 mb-5">
          <div className="flex items-center justify-between rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5 py-2.5">
            <div>
              <div className="text-xs font-semibold text-[var(--pf-text)]">Appearance</div>
              <div className="text-[11px] text-[var(--pf-text-muted)]">Switch Light / Dark mode</div>
            </div>
            <ThemeToggle />
          </div>
        </div>

        {/* Contact Info */}
        <div className="px-5 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--pf-text-muted)]">
            Get in Touch
          </p>

          <a
            href={getPhoneUrl(config)}
            className="flex items-center gap-3 text-sm text-pf-text-secondary
                       transition-colors duration-300 hover:text-(--pf-text)"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
            {getPhoneDisplay(config)}
          </a>

          <a
            href={`mailto:${config?.contact?.email}`}
            className="flex items-center gap-3 text-sm text-pf-text-secondary
                       transition-colors duration-300 hover:text-(--pf-text)"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            {config?.contact?.email}
          </a>
        </div>

        {/* WhatsApp CTA */}
        <div className="absolute bottom-8 left-5 right-5">
          <a
            href={getWhatsAppUrl(config)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2.5
                       rounded-xl bg-linear-to-r
                       from-[var(--pf-gradient-start)] via-(--pf-gradient-mid) to-(--pf-gradient-end)
                       px-6 py-4 text-sm font-bold text-white
                       shadow-lg shadow-[var(--pf-accent-glow)]
                       transition-all duration-300
                       hover:brightness-110 hover:shadow-xl
                       active:scale-[0.98]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Book via WhatsApp
          </a>
        </div>
      </div>
    </>
  );
}
