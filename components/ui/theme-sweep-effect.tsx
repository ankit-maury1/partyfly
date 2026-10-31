"use client";

import { memo } from "react";

/**
 * Ultra-lightweight, 100% GPU-composited atmospheric theme sweep.
 * Operates purely on `transform: translate3d` and `opacity` with zero DOM reflows,
 * delivering a buttery-smooth 60/120 FPS transition across all devices.
 */
export const ThemeSweepEffect = memo(function ThemeSweepEffect({
  theme,
}: {
  theme: "light" | "dark";
}) {
  const isDark = theme === "dark";

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[99999] overflow-hidden"
      aria-hidden="true"
    >
      {/* 1. Ambient Celestial Flash: Soft atmospheric wash */}
      <div
        className={`absolute inset-0 ${
          isDark
            ? "bg-gradient-to-br from-purple-950/20 via-pink-950/10 to-transparent"
            : "bg-gradient-to-br from-amber-200/25 via-rose-100/15 to-transparent"
        } animate-theme-flash`}
      />

      {/* 2. Luminous Celestial Beam: Sweeps diagonally from top-right down to bottom-left */}
      <div className="absolute -top-[40vh] -right-[20vw] w-[160px] sm:w-[220px] h-[220vh] origin-top-right animate-theme-beam">
        <div
          className="w-full h-full"
          style={{
            background: isDark
              ? "linear-gradient(90deg, transparent 0%, rgba(200,62,107,0.10) 20%, rgba(212,175,55,0.40) 48%, rgba(255,255,255,0.92) 50%, rgba(212,175,55,0.40) 52%, rgba(200,62,107,0.10) 80%, transparent 100%)"
              : "linear-gradient(90deg, transparent 0%, rgba(245,158,11,0.15) 20%, rgba(212,175,55,0.50) 48%, rgba(255,255,255,0.98) 50%, rgba(212,175,55,0.50) 52%, rgba(245,158,11,0.15) 80%, transparent 100%)",
            boxShadow: isDark
              ? "0 0 35px rgba(212,175,55,0.25), 0 0 70px rgba(200,62,107,0.15)"
              : "0 0 45px rgba(245,158,11,0.35), 0 0 90px rgba(212,175,55,0.25)",
          }}
        />
      </div>

      {/* 3. Micro Stardust Glints shooting with the beam */}
      <div className="absolute top-[12%] right-[18%] w-2 h-2 rounded-full bg-amber-300 blur-[0.5px] animate-theme-spark-1" />
      <div className="absolute top-[28%] right-[28%] w-1.5 h-1.5 rounded-full bg-rose-300 blur-[0.5px] animate-theme-spark-2" />
      <div className="absolute top-[42%] right-[12%] w-2.5 h-2.5 rounded-full bg-white blur-[0.5px] animate-theme-spark-3" />
    </div>
  );
});

export default ThemeSweepEffect;
