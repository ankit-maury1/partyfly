"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getWhatsAppUrl } from "@/config/site-config";

export default function WhatsAppFAB({ config }: { config?: any }) {
  const [showUnavailable, setShowUnavailable] = useState(false);
  const href = getWhatsAppUrl(config);

  useEffect(() => {
    if (showUnavailable) {
      const timer = setTimeout(() => setShowUnavailable(false), 6000);
      return () => clearTimeout(timer);
    }
  }, [showUnavailable]);

  const handleClick = (e: React.MouseEvent) => {
    if (!href || href === "#") {
      e.preventDefault();
      setShowUnavailable(true);
    }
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

      <a
        href={href || "#"}
        target={href && href !== "#" ? "_blank" : undefined}
        rel={href && href !== "#" ? "noopener noreferrer" : undefined}
        aria-label="Chat with us on WhatsApp"
        onClick={handleClick}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-[#25D366]/40
                   transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-[#25D366]/50
                   active:scale-95 sm:h-16 sm:w-16"
      >
        {/* Pulse rings behind the icon */}
        <span className="absolute inset-0 z-[-1] rounded-full bg-[#25D366] opacity-60
                         [animation:pulse-ring_2s_cubic-bezier(0.4,0,0.6,1)_infinite]" />
        <span className="absolute inset-0 z-[-1] rounded-full bg-[#25D366] opacity-40
                         [animation:pulse-ring_2s_cubic-bezier(0.4,0,0.6,1)_1s_infinite]" />

        <svg
          className="h-8 w-8 sm:h-9 sm:w-9"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </div>
  );
}
