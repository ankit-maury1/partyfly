"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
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

function ServicesIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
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

function ThemesIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  );
}

function ChatIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 17.5L4 20l.7-4.1A8.5 8.5 0 1 1 20.5 12" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 13h5" />
    </svg>
  );
}

// ── Bottom Navigation Bar ────────────────────────────────
export default function BottomNav({ config }: { config: any }) {
  const pathname = usePathname();
  const [themesPopupOpen, setThemesPopupOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    const handleChatbotState = (e: Event) => {
      const customEvent = e as CustomEvent<{ open?: boolean }>;
      setIsChatOpen(Boolean(customEvent.detail?.open));
    };
    window.addEventListener("partyfly:chatbot-state", handleChatbotState);
    return () => window.removeEventListener("partyfly:chatbot-state", handleChatbotState);
  }, []);

  const navItems = [
    { id: "home",     label: "Home",     href: "/",         icon: HomeIcon },
    { id: "services", label: "Services", href: "/services", icon: ServicesIcon },
    { id: "themes",   label: "Themes",   href: "/themes",   icon: ThemesIcon },
    { id: "contact",  label: "Contact",  href: "/contact",  icon: ContactIcon },
    { id: "chat",     label: "Chat",     href: "",          icon: ChatIcon },
  ];

  const isActive = (item: typeof navItems[0]) => {
    if (item.id === "chat") return isChatOpen;
    if (!item.href) return false;
    return item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  };

  const [showWhatsAppUnavailable, setShowWhatsAppUnavailable] = useState(false);
  const whatsappUrl = getWhatsAppUrl(config);

  const handleWhatsAppClick = (e: React.MouseEvent) => {
    if (!whatsappUrl || whatsappUrl === "#") {
      e.preventDefault();
      setShowWhatsAppUnavailable((prev) => !prev);
    }
  };

  // Close popups on route change
  useEffect(() => {
    setThemesPopupOpen(false);
    window.dispatchEvent(new CustomEvent("partyfly:close-chatbot"));
  }, [pathname]);

  const handleGenderSelect = (gender: "girl" | "boy") => {
    setThemesPopupOpen(false);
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
      {/* WhatsApp bubble just above the nav bar */}
      <div className="fixed bottom-[68px] right-4 z-[60] md:hidden">
        {showWhatsAppUnavailable && (
          <div
            role="alert"
            aria-live="polite"
            className="absolute bottom-full right-0 mb-3 w-72 rounded-2xl p-3.5 shadow-2xl backdrop-blur-xl border transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 text-left"
            style={{
              background: "var(--pf-surface, rgba(255,255,255,0.95))",
              borderColor: "var(--pf-border, rgba(0,0,0,0.1))",
              color: "var(--pf-text, #1e293b)",
              boxShadow: "0 16px 36px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div className="flex items-start gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold" style={{ color: "var(--pf-text, #1e293b)" }}>
                  WhatsApp Currently Unavailable
                </p>
                <p className="mt-0.5 text-xs leading-snug" style={{ color: "var(--pf-text-secondary, #64748b)" }}>
                  WhatsApp chat is currently unavailable. Please try again later or reach out via our contact page.
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <Link
                    href="/contact"
                    onClick={() => setShowWhatsAppUnavailable(false)}
                    className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
                    style={{
                      background: "linear-gradient(to right, var(--pf-gradient-start, #ec4899), var(--pf-gradient-end, #f97316))",
                    }}
                  >
                    Contact Page
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowWhatsAppUnavailable(false)}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <a
          href={whatsappUrl || "#"}
          target={whatsappUrl && whatsappUrl !== "#" ? "_blank" : undefined}
          rel={whatsappUrl && whatsappUrl !== "#" ? "noopener noreferrer" : undefined}
          aria-label="Chat on WhatsApp"
          onClick={handleWhatsAppClick}
          className="relative flex h-12 w-12 items-center justify-center rounded-full text-white transition-all duration-300 hover:scale-110 active:scale-95"
          style={{ background: "#25D366", boxShadow: "0 4px 16px rgba(37,211,102,0.45)" }}
        >
          <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-60 [animation:pulse-ring_2s_cubic-bezier(0.4,0,0.6,1)_infinite]" />
          <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-40 [animation:pulse-ring_2s_cubic-bezier(0.4,0,0.6,1)_1s_infinite]" />
          <svg className="relative z-10 h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </a>
      </div>

      {/* Backdrop for Themes popup */}
      {themesPopupOpen && (
        <div
          className="fixed inset-0 z-[63] bg-black/30 backdrop-blur-xs md:hidden"
          onClick={() => setThemesPopupOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Themes Popover Card */}
      {themesPopupOpen && (
        <div
          className="fixed bottom-[78px] left-1/2 -translate-x-1/2 z-[64] w-[90%] max-w-xs rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-3 shadow-2xl backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-2 md:hidden"
          style={{
            boxShadow: "0 16px 36px rgba(0, 0, 0, 0.28)",
          }}
        >
          <div className="flex items-center justify-between pb-2 mb-1 border-b border-[var(--pf-border)]">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
              Kids Themes
            </span>
            <Link
              href="/themes"
              onClick={() => setThemesPopupOpen(false)}
              className="text-[11px] font-semibold text-pf-accent hover:underline"
            >
              All Themes →
            </Link>
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <Link
              href="/themes?gender=girl#kids-themes"
              onClick={() => handleGenderSelect("girl")}
              className="flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-pink-500/10 active:bg-pink-500/15"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-pink-500/15 text-pink-500">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M5 16L3 7l6 4 3-6 3 6 6-4-2 9H5z" />
                </svg>
              </div>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold text-[var(--pf-text)]">
                  Girl Themes
                </span>
                <span className="text-[10px] text-[var(--pf-text-secondary)]">
                  Princess, fashion &amp; fairy setups
                </span>
              </div>
            </Link>

            <Link
              href="/themes?gender=boy#kids-themes"
              onClick={() => handleGenderSelect("boy")}
              className="flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-sky-500/10 active:bg-sky-500/15"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold text-[var(--pf-text)]">
                  Boy Themes
                </span>
                <span className="text-[10px] text-[var(--pf-text-secondary)]">
                  Superhero, Jungle &amp; space setups
                </span>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav
        id="bottom-nav"
        className="fixed bottom-0 left-0 right-0 z-[65] md:hidden"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
          background: "var(--pf-header-bg)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          borderTop: "1px solid var(--pf-border)",
          boxShadow: "0 -8px 32px rgba(0,0,0,0.15)",
        }}
      >
        <div className="flex min-h-[4.5rem] items-stretch">
          {navItems.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            const isThemes = item.id === "themes";
            const isChat = item.id === "chat";

            const content = (
              <span className="flex flex-col items-center justify-center gap-0.5 w-full h-full relative">
                {active && (
                  <span
                    className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-8 rounded-b-full"
                    style={{ background: "linear-gradient(to right, var(--pf-gradient-start), var(--pf-gradient-end))" }}
                  />
                )}
                <span
                  className={`relative flex items-center justify-center transition-all duration-300 ${active ? "scale-110" : "scale-100"}`}
                  style={{ color: active ? "var(--pf-accent)" : "var(--pf-text-secondary)" }}
                >
                  <Icon active={active} />
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <span
                    className="text-[10px] font-semibold transition-all duration-300"
                    style={{ color: active ? "var(--pf-accent)" : "var(--pf-text-secondary)" }}
                  >
                    {item.label}
                  </span>
                  {isThemes && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setThemesPopupOpen((prev) => !prev);
                      }}
                      aria-label="Toggle themes menu"
                      className="p-0.5 -mr-1 rounded text-pf-text-secondary hover:text-(--pf-text) transition-transform"
                    >
                      <svg
                        className={`h-2.5 w-2.5 transition-transform duration-200 ${themesPopupOpen ? "rotate-180" : ""
                          }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                        style={{ color: active ? "var(--pf-accent)" : "var(--pf-text-secondary)" }}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  )}
                </span>
              </span>
            );

            if (isChat) {
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={isChatOpen ? "Hide Partyfly assistant" : "Open Partyfly assistant"}
                  aria-expanded={isChatOpen}
                  onClick={() => window.dispatchEvent(new CustomEvent("partyfly:toggle-chatbot"))}
                  className="flex flex-1 min-h-16 items-center justify-center active:scale-95 transition-transform duration-150"
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                className="flex-1 flex min-h-16 items-center justify-center active:scale-95 transition-transform duration-150"
              >
                {content}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
