/**
 * Comprehensive phone number and WhatsApp number utility for PartyFly.
 * Ensures strict consistency across backend and frontend:
 * - Display format: "+91 12345 67890" (Standard Indian 5-5 grouping with +91)
 * - WhatsApp URL digits: "911234567890" (Clean international digits, no +, no spaces)
 * - Tel link: "tel:+911234567890" (RFC 3966 compliant)
 */

export const DEFAULT_PHONE_RAW = "";
export const DEFAULT_PHONE_DISPLAY = "";
export const DEFAULT_PHONE_TEL = "";

/**
 * Strips all non-digit characters and normalizes Indian country codes.
 * - Handles 10-digit mobile numbers by adding India's country code.
 * - Handles leading zeros and already-prefixed numbers.
 */
export function cleanPhoneDigits(input?: string | number | null): string {
  if (input == null) return "";
  let digits = String(input).replace(/\D/g, "");
  if (!digits) return "";

  // If 11 digits starting with 0, strip the leading 0.
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  // If standard 10-digit Indian number without country code, prepend 91
  if (digits.length === 10) {
    digits = `91${digits}`;
  }

  return digits;
}

/**
 * Returns a standardized display string for phone numbers.
 * Example: "+91 12345 67890"
 */
export function formatPhoneDisplay(
  input?: string | number | null,
  fallback: string = ""
): string {
  const digits = cleanPhoneDigits(input);
  if (!digits) return fallback;

  // Indian number (12 digits starting with 91)
  if (digits.length === 12 && digits.startsWith("91")) {
    const p1 = digits.slice(2, 7);
    const p2 = digits.slice(7, 12);
    return `+91 ${p1} ${p2}`;
  }

  // 10 digits fallback
  if (digits.length === 10) {
    const p1 = digits.slice(0, 5);
    const p2 = digits.slice(5, 10);
    return `+91 ${p1} ${p2}`;
  }

  // International numbers
  return `+${digits}`;
}

/**
 * Returns clean digits suitable for WhatsApp links.
 * Suitable for https://wa.me/<number>
 */
export function formatWhatsAppNumber(
  input?: string | number | null,
  fallback: string = ""
): string {
  const digits = cleanPhoneDigits(input);
  if (!digits || digits.length < 10) return fallback;
  return digits;
}

/**
 * Returns RFC 3966 compliant tel: URI without spaces or dashes.
 * Example: "tel:+911234567890"
 */
export function formatPhoneTel(
  input?: string | number | null,
  fallback: string = ""
): string {
  const digits = cleanPhoneDigits(input) || cleanPhoneDigits(fallback);
  if (!digits) return "";
  return `tel:+${digits}`;
}

/**
 * Safely extracts the phone number for display from SiteConfig.
 * Handles both new and legacy SiteConfig object shapes.
 */
export function getSitePhoneDisplay(
  config?: Record<string, unknown> | null,
  fallback: string = ""
): string {
  const contact = (config?.contact as Record<string, unknown>) || undefined;
  const wa = (contact?.whatsapp as Record<string, unknown> | string) || undefined;
  const raw =
    (contact?.phone as string | undefined) ||
    (typeof wa === "object" ? (wa?.displayNumber as string | undefined) || (wa?.number as string | undefined) : undefined) ||
    (typeof wa === "string" ? wa : null);

  return formatPhoneDisplay(raw, fallback);
}

/**
 * Safely extracts the clean WhatsApp number from SiteConfig.
 */
export function getSiteWhatsAppNumber(
  config?: Record<string, unknown> | null,
  fallback: string = ""
): string {
  const contact = (config?.contact as Record<string, unknown>) || undefined;
  const wa = (contact?.whatsapp as Record<string, unknown> | string) || undefined;
  const raw =
    (typeof wa === "object" ? (wa?.number as string | undefined) || (wa?.displayNumber as string | undefined) : null) ||
    (typeof wa === "string" && wa ? wa : null) ||
    (contact?.phone as string | undefined);

  return formatWhatsAppNumber(raw, fallback);
}

/**
 * Basic validation check for valid phone numbers.
 * Requires at least 10 digits.
 */
export function isValidPhoneNumber(input?: string | number | null): boolean {
  const digits = cleanPhoneDigits(input);
  return digits.length >= 10 && digits.length <= 15;
}
