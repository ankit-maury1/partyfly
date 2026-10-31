"use client";

import { useState } from "react";
import { useTheme } from "./theme-provider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const [sparkling, setSparkling] = useState(false);

  const handleClick = () => {
    // Light haptic tick on mobile if supported
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }

    setSparkling(true);
    setTimeout(() => setSparkling(false), 500);

    toggleTheme();
  };

  return (
    <div className="relative flex items-center justify-center">
      {/* ── Micro Sparks Burst on Click ── */}
      {sparkling && (
        <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
          <span className="absolute -top-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-amber-400 animate-spark-n" />
          <span className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-rose-400 animate-spark-s" />
          <span className="absolute top-1/2 -left-1 h-1 w-1 -translate-y-1/2 rounded-full bg-yellow-300 animate-spark-w" />
          <span className="absolute top-1/2 -right-1 h-1 w-1 -translate-y-1/2 rounded-full bg-purple-400 animate-spark-e" />
        </div>
      )}

      {/* ── 3D Celestial Coin Button ── */}
      <button
        onClick={handleClick}
        id="theme-toggle"
        data-theme-toggle
        type="button"
        aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
        title={`Switch to ${isDark ? "light" : "dark"} mode`}
        className="group relative h-9 w-9 sm:h-10 sm:w-10 rounded-full
                   border border-[var(--pf-border)] bg-[var(--pf-surface)] backdrop-blur-md
                   shadow-sm transition-all duration-300 ease-out
                   hover:scale-105 hover:border-[var(--pf-gold)]
                   hover:shadow-[0_0_16px_var(--pf-gold-glow)]
                   active:scale-90
                   focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-accent)]
                   cursor-pointer overflow-hidden p-0"
        style={{ perspective: 600 }}
      >
        {/* Soft radial inner aura */}
        <span
          className={`absolute inset-0 rounded-full transition-opacity duration-500 pointer-events-none ${
            isDark
              ? "bg-linear-to-tr from-purple-500/15 via-rose-500/15 to-amber-500/15 opacity-80"
              : "bg-linear-to-tr from-amber-400/20 via-rose-300/15 to-yellow-100/20 opacity-90"
          }`}
          aria-hidden="true"
        />

        {/* 3D Flipping Celestial Dial Container */}
        <div
          className="relative w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{
            transformStyle: "preserve-3d",
            transform: isDark ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          {/* FRONT FACE: SUN (Light Mode) */}
          <div
            className="absolute inset-0 flex items-center justify-center text-amber-500"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
          >
            <svg
              className="h-5 w-5 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)] transition-transform duration-300 group-hover:rotate-45"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity="0.25" />
              <path d="M12 2.5v2" />
              <path d="M12 19.5v2" />
              <path d="M5.22 5.22l1.42 1.42" />
              <path d="M17.36 17.36l1.42 1.42" />
              <path d="M2.5 12h2" />
              <path d="M19.5 12h2" />
              <path d="M5.22 18.78l1.42-1.42" />
              <path d="M17.36 6.64l1.42-1.42" />
            </svg>
          </div>

          {/* BACK FACE: MOON (Dark Mode) */}
          <div
            className="absolute inset-0 flex items-center justify-center text-[var(--pf-gold)]"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <svg
              className="h-[18px] w-[18px] drop-shadow-[0_0_8px_rgba(212,175,55,0.45)] transition-transform duration-300 group-hover:-rotate-12"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path
                d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
                fill="currentColor"
                fillOpacity="0.88"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Star Sparkle 1 */}
              <path
                className="animate-sparkle-1 text-amber-300"
                d="M19.5 4.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"
                fill="currentColor"
              />
              {/* Star Sparkle 2 */}
              <circle
                cx="16.8"
                cy="11.2"
                r="0.85"
                className="animate-sparkle-2 text-rose-300"
                fill="currentColor"
              />
            </svg>
          </div>
        </div>
      </button>
    </div>
  );
}
