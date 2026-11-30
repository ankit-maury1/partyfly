import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import { getPublicKidsThemeSlug, getPublicKidsThemeName } from "@/lib/public-kids-theme-name";
import { checkRateLimit } from "@/lib/rate-limit";

// ── Production constants ─────────────────────────────────
const CACHE_TTL_MS = 60_000;       // 60 seconds
const MAX_CACHE_SIZE = 500;        // Max entries in LRU cache
const MIN_QUERY_LEN = 1;
const MAX_QUERY_LEN = 80;
const MAX_RESULTS_SERVICES = 8;
const MAX_RESULTS_CATS = 4;
const MAX_RESULTS_THEMES = 4;

// ── Simple LRU Cache (no extra dependency) ───────────────
type CacheEntry = { results: any[]; expiresAt: number };
const searchCache = new Map<string, CacheEntry>();

function getCached(key: string): any[] | null {
  const entry = searchCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  // LRU: move to end
  searchCache.delete(key);
  searchCache.set(key, entry);
  return entry.results;
}

function setCache(key: string, results: any[]) {
  // Evict oldest if at capacity
  if (searchCache.size >= MAX_CACHE_SIZE) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey !== undefined) searchCache.delete(firstKey);
  }
  searchCache.set(key, { results, expiresAt: Date.now() + CACHE_TTL_MS });
}

// Prune stale entries every 2 minutes to prevent memory bloat
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of searchCache) {
      if (now > entry.expiresAt) searchCache.delete(key);
    }
  }, 2 * 60_000);
}

// ── Input sanitization ───────────────────────────────────
function sanitizeQuery(raw: string): string {
  return raw
    .trim()
    .substring(0, MAX_QUERY_LEN)
    // Remove regex special chars to prevent ReDoS
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\s+/g, " ");
}

// ── Get client IP for rate limiting ─────────────────────
function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

// ── Main handler ─────────────────────────────────────────
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  // 1. Rate limit: 60 requests per 60s per IP
  const ip = getClientIp(req);
  const rateResult = checkRateLimit(`search:${ip}`, {
    windowMs: 60_000,
    maxAttempts: 60,
  });

  if (!rateResult.allowed) {
    return NextResponse.json(
      { results: [], error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(rateResult.resetIn / 1000)),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // 2. Parse & validate query
  const rawQ = new URL(req.url).searchParams.get("q") ?? "";
  if (rawQ.length < MIN_QUERY_LEN) {
    return NextResponse.json({ results: [] });
  }

  const q = sanitizeQuery(rawQ);
  if (!q || q.length < MIN_QUERY_LEN) {
    return NextResponse.json({ results: [] });
  }

  // 3. Cache lookup (key = normalised lowercase)
  const cacheKey = q.toLowerCase();
  const cached = getCached(cacheKey);
  if (cached) {
    return NextResponse.json(
      { results: cached },
      { headers: { "X-Cache": "HIT", "Cache-Control": "no-store" } }
    );
  }

  // 4. DB query — lean(), minimal projection, hard limits
  try {
    await dbConnect();

    // Use case-insensitive regex; safe because we escaped special chars above
    const regex = new RegExp(q, "i");

    const [services, categories, themes] = await Promise.all([
      Service.find(
        {
          isActive: true,
          $or: [
            { title: regex },
            { description: regex },
            { category: regex },
            { theme: regex },
            { slug: regex },
          ],
        },
        // Projection — only fetch what we need
        { title: 1, slug: 1, shortId: 1, imageUrl: 1 }
      )
        .limit(MAX_RESULTS_SERVICES)
        .lean()
        .exec(),

      Category.find(
        {
          isActive: true,
          $or: [{ name: regex }, { slug: regex }],
        },
        { name: 1, slug: 1, shortId: 1 }
      )
        .limit(MAX_RESULTS_CATS)
        .lean()
        .exec(),

      KidsTheme.find(
        {
          isActive: true,
          $or: [{ name: regex }, { slug: regex }],
        },
        { name: 1, slug: 1, shortId: 1 }
      )
        .limit(MAX_RESULTS_THEMES)
        .lean()
        .exec(),
    ]);

    // 5. Shape results — minimal payload
    const results: { type: string; title: string; slug: string; imageUrl?: string }[] = [
      ...(services as any[]).map((s) => ({
        type: "service",
        title: s.title,
        slug: s.shortId ? `${s.slug}-${s.shortId}` : s.slug,
        imageUrl: s.imageUrl || undefined,
      })),
      ...(categories as any[]).map((c) => ({
        type: "category",
        title: c.name,
        slug: c.slug,
      })),
      ...(themes as any[]).map((t) => ({
        type: "theme",
        title: getPublicKidsThemeName(t.name, t.slug),
        slug: getPublicKidsThemeSlug(t.name, t.slug),
      })),
    ];

    // 6. Store in cache
    setCache(cacheKey, results);

    return NextResponse.json(
      { results },
      {
        headers: {
          "X-Cache": "MISS",
          "Cache-Control": "no-store",
          "X-RateLimit-Remaining": String(rateResult.remaining),
        },
      }
    );
  } catch (error) {
    console.error("[search] DB error:", error);
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}
