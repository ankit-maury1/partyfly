"use client";

import { useEffect, useState, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface GoogleReview {
  author_name: string;
  profile_photo_url?: string;
  rating: number;
  text?: string;
  relative_time_description?: string;
}

interface PlaceData {
  rating?: number;
  user_ratings_total?: number;
  reviews?: GoogleReview[];
}

interface CacheEntry {
  data: PlaceData;
  /** Unix timestamp (ms) when this entry expires */
  expiresAt: number;
  /** ISO string when data was last fetched — shown to user */
  fetchedAt: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CACHE_KEY = "pf_google_reviews_v3";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

// ─── Cache helpers ────────────────────────────────────────────────────────────

function readCache(): CacheEntry | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    if (!entry?.expiresAt || !entry?.data) return null;
    // Return null if expired so caller fetches fresh data
    if (Date.now() > entry.expiresAt) return null;
    return entry;
  } catch {
    return null;
  }
}

function writeCache(data: PlaceData): void {
  if (typeof window === "undefined") return;
  try {
    const entry: CacheEntry = {
      data,
      expiresAt: Date.now() + CACHE_TTL_MS,
      fetchedAt: new Date().toISOString(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // localStorage quota exceeded or private-browsing restriction — silently ignore
  }
}

function clearCache(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
}

/** Returns how many minutes are left before the cache expires, or 0 if expired. */
function minutesUntilExpiry(entry: CacheEntry): number {
  return Math.max(0, Math.round((entry.expiresAt - Date.now()) / 60_000));
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          aria-hidden="true"
          style={{
            fill:
              star <= Math.round(rating)
                ? "var(--pf-gold, #D4AF37)"
                : "currentColor",
            opacity: star <= Math.round(rating) ? 1 : 0.2,
          }}
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  );
}

function SkeletonCard() {
  return (
    <div className="pf-review-card pf-review-skeleton" aria-hidden="true">
      <div className="pf-review-skeleton-line pf-review-skeleton-short" />
      <div className="pf-review-skeleton-line pf-review-skeleton-stars" />
      <div className="pf-review-skeleton-line pf-review-skeleton-full" />
      <div className="pf-review-skeleton-line pf-review-skeleton-full" />
      <div className="pf-review-skeleton-line pf-review-skeleton-half" />
    </div>
  );
}

function ReviewCard({ review }: { review: GoogleReview }) {
  const [expanded, setExpanded] = useState(false);
  const text = review.text || "";
  const TRUNCATE = 200;
  const needsTruncate = text.length > TRUNCATE;

  return (
    <article className="pf-review-card">
      {/* Header */}
      <div className="pf-review-header">
        <div className="pf-review-avatar" aria-hidden="true">
          {review.profile_photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={review.profile_photo_url}
              alt={`${review.author_name} profile`}
              width={40}
              height={40}
              loading="lazy"
              referrerPolicy="no-referrer"
              style={{ borderRadius: "50%", objectFit: "cover" }}
            />
          ) : (
            <span className="pf-review-avatar-initials">
              {review.author_name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="pf-review-author-info">
          <span className="pf-review-author-name">{review.author_name}</span>
          {review.relative_time_description && (
            <span className="pf-review-time">
              {review.relative_time_description}
            </span>
          )}
        </div>
        {/* Google G badge */}
        <div className="pf-review-google-badge" aria-label="Verified Google review">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
        </div>
      </div>

      {/* Stars */}
      <div className="pf-review-stars">
        <StarRating rating={review.rating} />
      </div>

      {/* Text */}
      {text && (
        <div className="pf-review-text">
          <p>
            {needsTruncate && !expanded
              ? `${text.slice(0, TRUNCATE)}…`
              : text}
          </p>
          {needsTruncate && (
            <button
              className="pf-review-expand-btn"
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function OverallRating({
  rating,
  total,
}: {
  rating: number;
  total: number;
}) {
  return (
    <div className="pf-reviews-overall" aria-label={`Overall rating: ${rating} out of 5 based on ${total} reviews`}>
      <div className="pf-reviews-overall-score">{rating.toFixed(1)}</div>
      <div className="pf-reviews-overall-right">
        <StarRating rating={rating} size={20} />
        <p className="pf-reviews-overall-count">
          {total.toLocaleString("en-IN")} customers ratings 
        </p>
        <div className="pf-reviews-google-link">
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span>Powered by Google</span>
        </div>
      </div>
    </div>
  );
}

// ─── Cache status badge ───────────────────────────────────────────────────────

// function CacheStatusBadge({
//   fromCache,
//   minutesLeft,
// }: {
//   fromCache: boolean;
//   minutesLeft: number;
// }) {
//   return (
//     <div
//       className="pf-cache-badge"
//       title={
//         fromCache
//           ? `Cached · refreshes in ${minutesLeft} min`
//           : "Just fetched from Google"
//       }
//     >
//       <span
//         className={`pf-cache-dot ${fromCache ? "pf-cache-dot--hit" : "pf-cache-dot--miss"}`}
//       />
//       <span className="pf-cache-label">
//         {fromCache
//           ? `Cached · refreshes in ${minutesLeft}m`
//           : "Fresh from Google"}
//       </span>
//     </div>
//   );
// }

// ─── Main export ──────────────────────────────────────────────────────────────

export default function ClientReviews() {
  const [placeData, setPlaceData] = useState<PlaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [minutesLeft, setMinutesLeft] = useState(0);
  const [visible, setVisible] = useState(false);

  const fetchReviews = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);

    // 1. Try localStorage cache first (skip if forceRefresh)
    if (!forceRefresh) {
      const cached = readCache();
      if (cached) {
        setPlaceData(cached.data);
        setFromCache(true);
        setMinutesLeft(minutesUntilExpiry(cached));
        setLoading(false);
        return;
      }
    }

    // 2. Fetch from our cached API route
    try {
      const res = await fetch("/api/reviews", {
        // We handle freshness ourselves via localStorage; always get fresh from server route
        cache: "no-store",
      } as RequestInit);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data: PlaceData = await res.json();
      writeCache(data);
      setPlaceData(data);
      setFromCache(false);
      setMinutesLeft(60);
    } catch (err) {
      console.error("[ClientReviews] fetch failed:", err);
      // If fetch fails but we have an expired cache, show stale data with warning
      const stale = (() => {
        try {
          const raw = localStorage.getItem(CACHE_KEY);
          if (!raw) return null;
          const entry: CacheEntry = JSON.parse(raw);
          return entry?.data ?? null;
        } catch {
          return null;
        }
      })();

      if (stale) {
        setPlaceData(stale);
        setFromCache(true);
        setMinutesLeft(0);
      } else {
        setError("Unable to load reviews right now. Please try again later.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Intersection observer — lazy-load only when section is in view
  useEffect(() => {
    const el = document.getElementById("pf-client-reviews-section");
    if (!el) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Fetch when visible
  useEffect(() => {
    if (visible) fetchReviews();
  }, [visible, fetchReviews]);

  // Countdown timer updates every minute
  useEffect(() => {
    if (!fromCache) return;
    const interval = setInterval(() => {
      const cached = readCache();
      if (cached) setMinutesLeft(minutesUntilExpiry(cached));
      else setMinutesLeft(0);
    }, 60_000);
    return () => clearInterval(interval);
  }, [fromCache]);

  const reviews = placeData?.reviews ?? [];

  return (
    <>
      <style>{`
        /* ─────────────────────────────────────────────────────
           PARTYFLY — Client Reviews Styles
           Uses [data-theme] selectors to match the global
           design-system (not prefers-color-scheme media query)
           ───────────────────────────────────────────────────── */

        /* ── Card grid ── */
        .pf-reviews-grid {
          display: grid;
          gap: 1rem;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
        }

        /* ── Individual card — base (theme tokens drive colours) ── */
        .pf-review-card {
          background: var(--pf-surface);
          border: 1px solid var(--pf-border);
          border-radius: 1.25rem;
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          box-shadow: var(--pf-card-shadow);
          transition: transform 0.25s ease,
                      box-shadow 0.25s ease,
                      border-color 0.25s ease,
                      background 0.25s ease;
        }
        .pf-review-card:hover {
          transform: translateY(-3px);
          box-shadow: var(--pf-card-shadow-hover);
          border-color: var(--pf-border-hover);
        }

        /* Light: warm ivory-cream + gold-shimmer edge */
        [data-theme="light"] .pf-review-card {
          background: linear-gradient(145deg,
            rgba(255,252,248,0.98),
            rgba(255,245,235,0.92));
          border-color: rgba(212,175,55,0.12);
          border-top-color: rgba(255,255,255,1);
          border-left-color: rgba(255,255,255,0.9);
        }
        [data-theme="light"] .pf-review-card:hover {
          background: linear-gradient(145deg,
            rgba(255,248,236,1),
            rgba(255,238,218,0.96));
          border-color: rgba(212,175,55,0.38);
          box-shadow: var(--pf-card-shadow-hover), 0 0 20px rgba(212,175,55,0.15);
        }

        /* Dark: deep plum glass + faint gold inset */
        [data-theme="dark"] .pf-review-card {
          background: linear-gradient(135deg,
            rgba(255,248,243,0.05),
            rgba(212,175,55,0.03),
            rgba(255,248,243,0.04));
          border-color: rgba(212,175,55,0.10);
          border-top-color: rgba(212,175,55,0.16);
          border-left-color: rgba(212,175,55,0.08);
        }
        [data-theme="dark"] .pf-review-card:hover {
          background: linear-gradient(135deg,
            rgba(255,248,243,0.09),
            rgba(212,175,55,0.06),
            rgba(255,248,243,0.07));
          border-color: rgba(212,175,55,0.22);
          box-shadow: var(--pf-card-shadow-hover);
        }

        /* ── Card header ── */
        .pf-review-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .pf-review-avatar {
          width: 40px; height: 40px;
          border-radius: 50%;
          overflow: hidden;
          flex-shrink: 0;
          background: linear-gradient(135deg,
            var(--pf-gradient-start),
            var(--pf-gradient-end));
          display: flex; align-items: center; justify-content: center;
        }
        .pf-review-avatar-initials {
          font-size: 1rem; font-weight: 700; color: #fff;
          line-height: 1;
        }
        .pf-review-author-info {
          display: flex; flex-direction: column; gap: 1px;
          flex: 1; min-width: 0;
        }
        .pf-review-author-name {
          font-size: 0.875rem; font-weight: 700;
          color: var(--pf-text);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .pf-review-time {
          font-size: 0.75rem;
          color: var(--pf-text-secondary);
        }
        .pf-review-google-badge {
          flex-shrink: 0;
          display: flex; align-items: center;
        }

        /* ── Stars ── */
        .pf-review-stars { display: flex; align-items: center; }

        /* ── Review text ── */
        .pf-review-text {
          font-size: 0.875rem; line-height: 1.6;
          color: var(--pf-text-secondary);
        }
        .pf-review-expand-btn {
          background: none; border: none; padding: 0; cursor: pointer;
          font-size: 0.8rem; font-weight: 600;
          color: var(--pf-accent);
          margin-top: 0.25rem;
          transition: opacity 0.15s;
        }
        .pf-review-expand-btn:hover { opacity: 0.75; }

        /* ── Overall rating block ── */
        .pf-reviews-overall {
          display: flex; align-items: center; gap: 1.25rem;
          margin-bottom: 2rem;
          padding: 1.25rem 1.5rem;
          background: var(--pf-surface);
          border: 1px solid var(--pf-border);
          border-radius: 1.5rem;
          box-shadow: var(--pf-card-shadow);
          width: fit-content;
          transition: background 0.2s, border-color 0.2s;
        }
        [data-theme="light"] .pf-reviews-overall {
          background: linear-gradient(145deg,
            rgba(255,252,248,0.98),
            rgba(255,245,235,0.92));
          border-color: rgba(212,175,55,0.18);
        }
        [data-theme="dark"] .pf-reviews-overall {
          background: linear-gradient(135deg,
            rgba(255,248,243,0.06),
            rgba(212,175,55,0.04),
            rgba(255,248,243,0.05));
          border-color: rgba(212,175,55,0.14);
          border-top-color: rgba(212,175,55,0.22);
        }
        .pf-reviews-overall-score {
          font-size: 3rem; font-weight: 900; line-height: 1;
          background: linear-gradient(135deg,
            var(--pf-gradient-start),
            var(--pf-gradient-end));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .pf-reviews-overall-right {
          display: flex; flex-direction: column; gap: 0.3rem;
        }
        .pf-reviews-overall-count {
          font-size: 0.8rem;
          color: var(--pf-text-secondary);
          margin: 0;
        }
        .pf-reviews-google-link {
          display: flex; align-items: center; gap: 0.3rem;
          font-size: 0.75rem;
          color: var(--pf-text-muted);
        }

        /* ── Skeleton shimmer — uses project tokens (dark-aware) ── */
        .pf-review-skeleton { pointer-events: none; }
        .pf-review-skeleton-line {
          border-radius: 0.5rem;
          height: 12px;
          background: linear-gradient(
            90deg,
            var(--pf-skeleton-base) 25%,
            var(--pf-skeleton-shine) 50%,
            var(--pf-skeleton-base) 75%
          );
          background-size: 200% 100%;
          animation: pf-shimmer 1.5s ease-in-out infinite;
        }
        .pf-review-skeleton-short { width: 50%; }
        .pf-review-skeleton-stars { width: 35%; height: 14px; }
        .pf-review-skeleton-full { width: 100%; }
        .pf-review-skeleton-half { width: 65%; }
        @keyframes pf-shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* ── Cache status badge ── */
        .pf-cache-badge {
          display: inline-flex; align-items: center; gap: 0.4rem;
          font-size: 0.72rem;
          color: var(--pf-text-secondary);
          background: var(--pf-surface);
          border: 1px solid var(--pf-border);
          border-radius: 999px;
          padding: 0.2rem 0.6rem;
          margin-bottom: 1.25rem;
          user-select: none;
          transition: background 0.2s, border-color 0.2s;
        }
        [data-theme="dark"] .pf-cache-badge {
          background: rgba(255,248,243,0.05);
          border-color: rgba(212,175,55,0.12);
        }
        .pf-cache-dot {
          width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
        }
        .pf-cache-dot--hit  { background: #22c55e; }
        .pf-cache-dot--miss { background: var(--pf-gold, #D4AF37); }
        .pf-cache-label { line-height: 1; }

        /* ── Refresh button ── */
        .pf-reviews-refresh-btn {
          background: none; border: none; cursor: pointer; padding: 0;
          font-size: 0.78rem; font-weight: 600;
          color: var(--pf-accent);
          opacity: 0.8;
          transition: opacity 0.15s;
          margin-left: 0.5rem;
        }
        .pf-reviews-refresh-btn:hover { opacity: 1; }

        /* ── Error state ── */
        .pf-reviews-error {
          padding: 2rem; text-align: center;
          color: var(--pf-text-secondary); font-size: 0.9rem;
        }

        /* ── Empty state ── */
        .pf-reviews-empty {
          padding: 2rem; text-align: center;
          color: var(--pf-text-muted); font-size: 0.9rem;
        }
      `}</style>

      <div id="pf-client-reviews-section">
        {/* Cache status + manual refresh */}
        {/* {!loading && !error && placeData && (
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.25rem" }}>
            <button
              className="pf-reviews-refresh-btn"
              onClick={() => {
                clearCache();
                fetchReviews(true);
              }}
              aria-label="Refresh reviews"
              title="refresh reviews"
            >
              ↻ Refresh Reviews
            </button>
          </div>
        )} */}

        {/* Overall score */}
        {!loading && placeData?.rating && placeData?.user_ratings_total && (
          <OverallRating
            rating={placeData.rating}
            total={placeData.user_ratings_total}
          />
        )}

        {/* Reviews grid */}
        {loading ? (
          <div className="pf-reviews-grid" aria-busy="true" aria-label="Loading reviews">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="pf-reviews-error" role="alert">
            <p>{error}</p>
            <button
              className="pf-reviews-refresh-btn"
              style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}
              onClick={() => fetchReviews(true)}
            >
              Try again
            </button>
          </div>
        ) : reviews.length === 0 ? (
          <div className="pf-reviews-empty">
            <p>No reviews available yet.</p>
          </div>
        ) : (
          <div
            className="pf-reviews-grid"
            aria-label={`Customer reviews — ${reviews.length} shown`}
          >
            {reviews.map((review, i) => (
              <ReviewCard key={`${review.author_name}-${i}`} review={review} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
