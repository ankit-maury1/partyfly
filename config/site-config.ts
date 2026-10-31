// ═══════════════════════════════════════════════════════
// PARTYFLY — Site Configuration Helpers
// ═══════════════════════════════════════════════════════

// ── Navigation (Hardcoded since it maps to Next.js routes) ──
export const navLinks = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Themes", href: "/themes" },
  { label: "Contact", href: "/contact" },
];

// ── Helper: Safely extract WhatsApp number (handles old string OR new object shape) ──
function extractWhatsAppNumber(config: any): string {
  const wa = config?.contact?.whatsapp;
  let raw = '';
  if (typeof wa === 'string' && wa) {
    raw = wa;
  } else if (typeof wa === 'object' && wa?.number) {
    raw = String(wa.number);
  } else if (config?.contact?.phone) {
    raw = String(config.contact.phone);
  }

  let clean = raw.replace(/\D/g, '');
  if (!clean) return '';
  // If 10 digits (e.g., standard Indian mobile without country code), prepend 91
  if (clean.length === 10) {
    clean = `91${clean}`;
  }
  return clean;
}

// ── Helper: Generate WhatsApp URL ──────────────────────
export function getWhatsAppUrl(config: any, customMessage?: string): string {
  const number = extractWhatsAppNumber(config);
  if (!number) return '';
  const wa = config?.contact?.whatsapp;
  const defaultMessage = (typeof wa === 'object' ? wa?.defaultMessage : '') ?? '';
  const message = customMessage ?? defaultMessage;
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${number}${encoded}`;
}

// ── Helper: Generate WhatsApp URL (no message) ─────────
export function getWhatsAppUrlSimple(config: any): string {
  const number = extractWhatsAppNumber(config);
  if (!number) return '';
  return `https://wa.me/${number}`;
}

// ── Helper: Generate tel: link ─────────────────────────
export function getPhoneUrl(config: any): string {
  if (!config?.contact) return '';
  return `tel:${config.contact.phone}`;
}
