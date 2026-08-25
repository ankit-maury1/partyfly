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

// ── Helper: Safely extract WhatsApp number (handles old string OR new object shape) ──
function extractWhatsAppNumber(config: any): string {
  const wa = config?.contact?.whatsapp;
  if (!wa) return '';
  // Old DB shape: contact.whatsapp = "9580305553" (plain string)
  if (typeof wa === 'string') return wa.replace(/\D/g, '');
  // New DB shape: contact.whatsapp = { number: "91...", ... }
  if (typeof wa === 'object' && wa.number) return String(wa.number).replace(/\D/g, '');
  return '';
}

// ── Helper: Generate WhatsApp URL ──────────────────────
export function getWhatsAppUrl(config: any, customMessage?: string): string {
  const number = extractWhatsAppNumber(config);
  if (!number) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[PartyFly] WhatsApp number not found in site config. Check SiteConfig in DB.');
    }
    return '#';
  }
  const wa = config?.contact?.whatsapp;
  const defaultMessage = (typeof wa === 'object' ? wa?.defaultMessage : '') ?? '';
  const message = customMessage ?? defaultMessage;
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${number}${encoded}`;
}

// ── Helper: Generate WhatsApp URL (no message) ─────────
export function getWhatsAppUrlSimple(config: any): string {
  const number = extractWhatsAppNumber(config);
  if (!number) return '#';
  return `https://wa.me/${number}`;
}

// ── Helper: Generate tel: link ─────────────────────────
export function getPhoneUrl(config: any): string {
  if (!config?.contact) return '';
  return `tel:${config.contact.phone}`;
}
