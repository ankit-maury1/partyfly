/**
 * Category & Kids Theme Normalization and Resolution Service
 * Ensures categories and kids themes remain constant, unique, and clean
 * across admin services, image pipeline, and public views.
 */

export interface CanonicalOption {
  name: string;
  slug: string;
  shortId?: string;
  icon?: string;
}

export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Clean a slug from name or raw text.
 * Strips any random trailing hash (e.g. -a8e075 or -0a3d63) if present.
 */
export function cleanSlug(text: string): string {
  if (!text || typeof text !== "string") return "";
  const withoutHash = text.trim().replace(/-[a-f0-9]{6}$/i, "");
  return withoutHash
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Format a string to Title Case nicely (e.g., "birthday" -> "Birthday", "kids-party" -> "Kids Party")
 */
export function toTitleCase(str: string): string {
  if (!str || typeof str !== "string") return "";
  const cleaned = str.replace(/-[a-f0-9]{6}$/i, "").replace(/-/g, " ").trim();
  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Normalizes an array of category identifiers (which might contain raw names, lowercase,
 * uppercase, slug-with-hash like "birthday-a8e075", etc.) into clean, canonical, deduplicated names.
 */
export function normalizeCategoryList(
  input: string | string[] | undefined | null,
  canonicalList: CanonicalOption[] = []
): string[] {
  if (!input) return [];
  const items = Array.isArray(input) ? input : [input];

  const result: string[] = [];
  const seen = new Set<string>();

  for (const raw of items) {
    if (!raw || typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // Check against canonical options (by name, slug, or shortId)
    const normalizedKey = trimmed.toLowerCase();
    const withoutHash = normalizedKey.replace(/-[a-f0-9]{6}$/i, "");
    const baseSlug = cleanSlug(trimmed);

    const match = canonicalList.find((c) => {
      const cName = c.name?.toLowerCase();
      const cSlug = c.slug?.toLowerCase();
      const cShort = c.shortId?.toLowerCase();
      return (
        cName === normalizedKey ||
        cSlug === normalizedKey ||
        cSlug === withoutHash ||
        cSlug === baseSlug ||
        (cShort && normalizedKey.includes(cShort))
      );
    });

    const canonicalName = match ? match.name : toTitleCase(trimmed);
    const lowerName = canonicalName.toLowerCase();

    if (!seen.has(lowerName)) {
      seen.add(lowerName);
      result.push(canonicalName);
    }
  }

  return result;
}

/**
 * Normalizes an array of kids theme identifiers into clean, canonical, deduplicated names.
 */
export function normalizeThemeList(
  input: string | string[] | undefined | null,
  canonicalList: CanonicalOption[] = []
): string[] {
  if (!input) return [];
  const items = Array.isArray(input) ? input : [input];

  const result: string[] = [];
  const seen = new Set<string>();

  for (const raw of items) {
    if (!raw || typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const normalizedKey = trimmed.toLowerCase();
    const withoutHash = normalizedKey.replace(/-[a-f0-9]{6}$/i, "");
    const baseSlug = cleanSlug(trimmed);

    const match = canonicalList.find((t) => {
      const tName = t.name?.toLowerCase();
      const tSlug = t.slug?.toLowerCase();
      const tShort = t.shortId?.toLowerCase();
      return (
        tName === normalizedKey ||
        tSlug === normalizedKey ||
        tSlug === withoutHash ||
        tSlug === baseSlug ||
        (tShort && normalizedKey.includes(tShort))
      );
    });

    const canonicalName = match ? match.name : toTitleCase(trimmed);
    const lowerName = canonicalName.toLowerCase();

    if (!seen.has(lowerName)) {
      seen.add(lowerName);
      result.push(canonicalName);
    }
  }

  return result;
}
