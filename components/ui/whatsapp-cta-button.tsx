"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface WhatsAppCTAButtonProps {
  href?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  ariaLabel?: string;
}

export default function WhatsAppCTAButton({
  href,
  className,
  style,
  children,
  ariaLabel = "Chat on WhatsApp",
}: WhatsAppCTAButtonProps) {
  const [showUnavailable, setShowUnavailable] = useState(false);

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
    <div className="relative inline-flex flex-col items-center">
      <a
        href={href || "#"}
        target={href && href !== "#" ? "_blank" : undefined}
        rel={href && href !== "#" ? "noopener noreferrer" : undefined}
        aria-label={ariaLabel}
        onClick={handleClick}
        className={className}
        style={style}
      >
        {children}
      </a>

      {showUnavailable && (
        <div
          role="alert"
          aria-live="polite"
          className="mt-3 w-full max-w-sm rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl transition-all duration-300 text-left animate-in fade-in slide-in-from-top-2"
          style={{
            background: "rgba(255, 255, 255, 0.95)",
            borderColor: "rgba(255, 255, 255, 0.5)",
            color: "#1e293b",
            boxShadow: "0 16px 36px rgba(0, 0, 0, 0.25)",
          }}
        >
          <div className="flex items-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-900">WhatsApp Currently Unavailable</p>
              <p className="mt-0.5 text-xs text-gray-600 leading-snug">
                WhatsApp chat is currently unavailable. Please try again later or reach out via our contact page.
              </p>
              <div className="mt-2.5 flex items-center gap-2">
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
    </div>
  );
}
