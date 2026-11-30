// ═══════════════════════════════════════════════════════
// PARTYFLY — Site Configuration Helpers
// ═══════════════════════════════════════════════════════

import {
  formatPhoneDisplay,
  formatWhatsAppNumber,
  formatPhoneTel,
  getSitePhoneDisplay,
  getSiteWhatsAppNumber,
  DEFAULT_PHONE_RAW,
  DEFAULT_PHONE_DISPLAY,
  DEFAULT_PHONE_TEL,
} from "@/lib/phone";

export {
  formatPhoneDisplay,
  formatWhatsAppNumber,
  formatPhoneTel,
  getSitePhoneDisplay,
  getSiteWhatsAppNumber,
  DEFAULT_PHONE_RAW,
  DEFAULT_PHONE_DISPLAY,
  DEFAULT_PHONE_TEL,
};

// ── Navigation (Hardcoded since it maps to Next.js routes) ──
export const navLinks = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Themes", href: "/themes" },
  { label: "About", href: "/about" },
  { label: "FAQs", href: "/faq" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
];

// ── Helper: Safely extract WhatsApp number (clean digits with country code) ──
function extractWhatsAppNumber(config: any): string {
  return getSiteWhatsAppNumber(config);
}

// ── Helper: Generate WhatsApp URL ──────────────────────
export function getWhatsAppUrl(config: any, customMessage?: string): string {
  const number = extractWhatsAppNumber(config);
  if (!number) return "";
  const wa = config?.contact?.whatsapp;
  const defaultMessage = (typeof wa === "object" ? wa?.defaultMessage : "") ?? "";
  const message = customMessage ?? defaultMessage;
  const encoded = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number}${encoded}`;
}

// ── Helper: Generate WhatsApp URL (no message) ─────────
export function getWhatsAppUrlSimple(config: any): string {
  const number = extractWhatsAppNumber(config);
  if (!number) return "";
  return `https://wa.me/${number}`;
}

// ── Helper: Generate valid tel: link ───────────────────
export function getPhoneUrl(config: any): string {
  const raw =
    config?.contact?.phone ||
    config?.contact?.whatsapp?.number ||
    config?.contact?.whatsapp?.displayNumber ||
    (typeof config?.contact?.whatsapp === "string" ? config.contact.whatsapp : null);

  return formatPhoneTel(raw);
}

// ── Helper: Format phone number for UI display ────────
export function getPhoneDisplay(config: any): string {
  return getSitePhoneDisplay(config);
}
