"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useUX } from "./ux-provider";
import { getWhatsAppUrl } from "@/config/site-config";

export default function WhatsAppFAB({ config }: { config?: any }) {
  const { openWhatsAppQuoteSheet } = useUX();
  const [showUnavailable, setShowUnavailable] = useState(false);
  const href = getWhatsAppUrl(config);

  useEffect(() => {
    if (showUnavailable) {
      const timer = setTimeout(() => setShowUnavailable(false), 6000);
      return () => clearTimeout(timer);
    }
  }, [showUnavailable]);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!href || href === "#") {
      setShowUnavailable(true);
      return;
    }
    openWhatsAppQuoteSheet();
  };

  return (
    <div className="group fixed bottom-6 right-6 z-50 sm:bottom-8 sm:right-8">
      {showUnavailable && (
        <div
          role="alert"
          aria-live="polite"
          className="absolute bottom-full right-0 mb-3 w-72 sm:w-80 rounded-2xl p-4 shadow-2xl backdrop-blur-xl border transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 text-left"
          style={{
            background: "var(--pf-surface, rgba(255,255,255,0.95))",
            borderColor: "var(--pf-border, rgba(0,0,0,0.1))",
            color: "var(--pf-text, #1e293b)",
            boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
          }}
        >
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold" style={{ color: "var(--pf-text, #1e293b)" }}>
                WhatsApp Currently Unavailable
              </p>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--pf-text-secondary, #64748b)" }}>
                WhatsApp chat is currently unavailable. Please try again later or reach out via our contact page.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <Link
                  href="/contact"
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
                  style={{
                    background: "linear-gradient(to right, var(--pf-gradient-start, #ec4899), var(--pf-gradient-end, #f97316))",
                  }}
                >
                  Contact Page
                </Link>
                <button
                  type="button"
                  onClick={() => setShowUnavailable(false)}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-gray-500 hover:text-gray-900 transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <span
        className="pointer-events-none absolute right-full mr-3 top-1/2 -translate-y-1/2 hidden whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md border border-white/10 animate-in fade-in duration-150 md:group-hover:block"
        style={{ background: "rgba(17, 24, 39, 0.92)" }}
      >
        WhatsApp Support
      </span>

      <a
        href={href || "#"}
        target={href && href !== "#" ? "_blank" : undefined}
        rel={href && href !== "#" ? "noopener noreferrer" : undefined}
        aria-label="Chat with us on WhatsApp"
        onClick={handleClick}
        className="relative flex h-13 w-13 items-center justify-center rounded-2xl text-white ring-2 ring-white/85 dark:ring-black/30
                   transition-all duration-300 hover:-translate-y-0.5 hover:scale-105
                   active:scale-95 sm:h-14 sm:w-14"
        style={{
          background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
          boxShadow: "0 10px 24px rgba(18, 140, 126, 0.35)",
        }}
      >
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 flex h-3 w-3"
        >
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400 border-2 border-white" />
        </span>

        <svg
          className="h-7 w-7"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </div>
  );
}
