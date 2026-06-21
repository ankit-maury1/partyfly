// ═══════════════════════════════════════════════════════
// PARTYFLY — Theme Colors
// Single source of truth for all color values.
// When the client requests color changes, update values
// here AND mirror them in globals.css CSS variables.
// ═══════════════════════════════════════════════════════

// ── Brand Colors (shared across both themes) ───────────
export const brandColors = {
  gradient: {
    start: "#d946ef",  // Fuchsia
    mid: "#ec4899",    // Pink
    end: "#f97316",    // Orange
  },
  accent: {
    base: "#d946ef",
    soft: "rgba(217, 70, 239, 0.10)",
    glow: "rgba(217, 70, 239, 0.25)",
  },
  status: {
    success: "#10b981",
    warning: "#f59e0b",
    danger: "#ef4444",
    starRating: "#f59e0b",
  },
} as const;

// ── Light Theme ────────────────────────────────────────
export const lightTheme = {
  bg: "#faf9fb",
  bgAlt: "#f3f1f6",
  surface: "#ffffff",
  surfaceHover: "#f5f3f7",
  border: "rgba(0, 0, 0, 0.08)",
  borderHover: "rgba(0, 0, 0, 0.14)",

  text: "#1a1a2e",
  textSecondary: "#5a5a72",
  textMuted: "#8e8ea0",
  textInverse: "#ffffff",

  accent: brandColors.accent.base,
  accentHover: "#c026d3",
  accentSoft: brandColors.accent.soft,
  accentGlow: brandColors.accent.glow,

  gradientStart: brandColors.gradient.start,
  gradientMid: brandColors.gradient.mid,
  gradientEnd: brandColors.gradient.end,

  headerBg: "rgba(255, 255, 255, 0.72)",
  headerBorder: "rgba(0, 0, 0, 0.06)",

  cardShadow: "0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)",
  cardShadowHover: "0 4px 12px rgba(0,0,0,0.10), 0 8px 32px rgba(0,0,0,0.06)",

  skeletonBase: "#e8e5ec",
  skeletonShine: "#f5f3f7",

  starRating: brandColors.status.starRating,

  footerBg: "#1a1a2e",
  footerText: "#c4c4d4",
  footerMuted: "#6b6b82",
} as const;

// ── Dark Theme ─────────────────────────────────────────
export const darkTheme = {
  bg: "#07070b",
  bgAlt: "#0e0e16",
  surface: "rgba(255, 255, 255, 0.03)",
  surfaceHover: "rgba(255, 255, 255, 0.06)",
  border: "rgba(255, 255, 255, 0.06)",
  borderHover: "rgba(255, 255, 255, 0.12)",

  text: "#ededed",
  textSecondary: "#a0a0b4",
  textMuted: "rgba(255, 255, 255, 0.40)",
  textInverse: "#07070b",

  accent: brandColors.accent.base,
  accentHover: "#e879f9",
  accentSoft: "rgba(217, 70, 239, 0.12)",
  accentGlow: "rgba(217, 70, 239, 0.30)",

  gradientStart: brandColors.gradient.start,
  gradientMid: brandColors.gradient.mid,
  gradientEnd: brandColors.gradient.end,

  headerBg: "rgba(7, 7, 11, 0.72)",
  headerBorder: "rgba(255, 255, 255, 0.06)",

  cardShadow: "0 1px 3px rgba(0,0,0,0.3), 0 4px 16px rgba(0,0,0,0.2)",
  cardShadowHover: "0 4px 12px rgba(0,0,0,0.4), 0 8px 32px rgba(0,0,0,0.3)",

  skeletonBase: "rgba(255, 255, 255, 0.05)",
  skeletonShine: "rgba(255, 255, 255, 0.10)",

  starRating: brandColors.status.starRating,

  footerBg: "#0a0a12",
  footerText: "rgba(255, 255, 255, 0.55)",
  footerMuted: "rgba(255, 255, 255, 0.30)",
} as const;

export type ThemeColors = typeof lightTheme;
