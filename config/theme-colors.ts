// ═══════════════════════════════════════════════════════
// PARTYFLY — Theme Colors
// Single source of truth for all color values.
// Matches CSS variables in app/(public)/globals.css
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
    hover: "#c026d3",
    soft: "rgba(217, 70, 239, 0.08)",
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
  bg: "#FEFAFC",
  bgAlt: "#F8F3F7",
  surface: "rgba(253, 242, 255, 0.85)",
  surfaceHover: "rgba(255, 235, 245, 1)",
  border: "rgba(217, 70, 239, 0.08)",
  borderHover: "rgba(217, 70, 239, 0.15)",

  text: "#2C2D35",
  textSecondary: "#646675",
  textMuted: "#9CA3AF",
  textInverse: "#FFFFFF",

  accent: brandColors.accent.base,
  accentHover: brandColors.accent.hover,
  accentSoft: brandColors.accent.soft,
  accentGlow: brandColors.accent.glow,

  gradientStart: brandColors.gradient.start,
  gradientMid: brandColors.gradient.mid,
  gradientEnd: brandColors.gradient.end,

  headerBg: "rgba(254, 250, 252, 0.75)",
  headerBorder: "rgba(0, 0, 0, 0.05)",

  cardShadow: "0 4px 20px rgba(0, 0, 0, 0.04), 0 1px 3px rgba(0, 0, 0, 0.02)",
  cardShadowHover: "0 10px 30px rgba(0, 0, 0, 0.08), 0 4px 8px rgba(0, 0, 0, 0.04)",

  skeletonBase: "#E2E4EB",
  skeletonShine: "#F1F2F5",

  starRating: brandColors.status.starRating,

  footerBg: "#1C1D24",
  footerText: "#C2C4D1",
  footerMuted: "#989AAF",
} as const;

// ── Dark Theme ─────────────────────────────────────────
export const darkTheme = {
  bg: "#0F1015",
  bgAlt: "#16171E",
  surface: "rgba(255, 255, 255, 0.04)",
  surfaceHover: "rgba(255, 255, 255, 0.08)",
  border: "rgba(255, 255, 255, 0.06)",
  borderHover: "rgba(255, 255, 255, 0.12)",

  text: "#E4E5EB",
  textSecondary: "#A0A2B1",
  textMuted: "#6A6D7C",
  textInverse: "#0F1015",

  accent: brandColors.accent.base,
  accentHover: "#e879f9",
  accentSoft: "rgba(217, 70, 239, 0.12)",
  accentGlow: "rgba(217, 70, 239, 0.30)",

  gradientStart: brandColors.gradient.start,
  gradientMid: brandColors.gradient.mid,
  gradientEnd: brandColors.gradient.end,

  headerBg: "rgba(15, 16, 21, 0.75)",
  headerBorder: "rgba(255, 255, 255, 0.06)",

  cardShadow: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.04)",
  cardShadowHover: "0 12px 48px rgba(0, 0, 0, 0.6), inset 0 0 0 1px rgba(255, 255, 255, 0.08)",

  skeletonBase: "rgba(255, 255, 255, 0.06)",
  skeletonShine: "rgba(255, 255, 255, 0.12)",

  starRating: brandColors.status.starRating,

  footerBg: "#0A0B0E",
  footerText: "rgba(255, 255, 255, 0.65)",
  footerMuted: "rgba(255, 255, 255, 0.5)",
} as const;

export type ThemeColors = typeof lightTheme;
