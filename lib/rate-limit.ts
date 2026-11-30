// ── Simple in-memory rate limiter ────────────────────────
// No external dependency needed. Resets on server restart.
// For production, consider Redis-based rate limiting.

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();
const MAX_ENTRIES = 10_000;

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (now > entry.resetAt) store.delete(key);
  }
}, 5 * 60 * 1000);

export interface RateLimitConfig {
  windowMs: number;   // Time window in milliseconds
  maxAttempts: number; // Max requests per window
}

export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = { windowMs: 15 * 60 * 1000, maxAttempts: 10 }
): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  if (store.size >= MAX_ENTRIES && !store.has(identifier)) {
    for (const [key, entry] of store) {
      if (now > entry.resetAt) store.delete(key);
      if (store.size < MAX_ENTRIES) break;
    }
    if (store.size >= MAX_ENTRIES) {
      return { allowed: false, remaining: 0, resetIn: 60_000 };
    }
  }
  const entry = store.get(identifier);

  if (!entry || now > entry.resetAt) {
    // First request or window expired — reset
    store.set(identifier, { count: 1, resetAt: now + config.windowMs });
    return { allowed: true, remaining: config.maxAttempts - 1, resetIn: config.windowMs };
  }

  entry.count++;

  if (entry.count > config.maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      resetIn: entry.resetAt - now,
    };
  }

  return {
    allowed: true,
    remaining: config.maxAttempts - entry.count,
    resetIn: entry.resetAt - now,
  };
}
