// ═══════════════════════════════════════════════════════
// PARTYFLY — Site Configuration Helpers
// ═══════════════════════════════════════════════════════

// ── Navigation (Hardcoded since it maps to Next.js routes) ──
export const navLinks = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Themes", href: "/themes" },
  { label: "Contact", href: "#contact" },
];

// ── Helper: Generate WhatsApp URL ──────────────────────
export function getWhatsAppUrl(config: any, customMessage?: string): string {
  if (!config?.contact?.whatsapp) return '';
  const { number, defaultMessage } = config.contact.whatsapp;
  const message = customMessage ?? defaultMessage;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

// ── Helper: Generate WhatsApp URL (no message) ─────────
export function getWhatsAppUrlSimple(config: any): string {
  if (!config?.contact?.whatsapp) return '';
  return `https://wa.me/${config.contact.whatsapp.number}`;
}

// ── Helper: Generate tel: link ─────────────────────────
export function getPhoneUrl(config: any): string {
  if (!config?.contact) return '';
  return `tel:${config.contact.phone}`;
}
