import { NextResponse } from "next/server";
import { getGoogleReviews } from "@/lib/data-fetchers";

/**
 * GET /api/reviews
 *
 * Returns cached Google Place data (name, rating, user_ratings_total, reviews).
 * Server-side cache is managed by unstable_cache in data-fetchers (revalidate: 3600).
 * Clients are additionally instructed to cache for 1 hour via Cache-Control headers,
 * so browsers / CDN edges won't re-request within that window either.
 */
export const dynamic = "force-dynamic"; // route itself is dynamic but data comes from Next cache
export const revalidate = 3600; // ISR: re-generate at most once per hour

export async function GET() {
  try {
    const data = await getGoogleReviews();

    if (!data) {
      return NextResponse.json(
        { error: "Reviews unavailable" },
        {
          status: 503,
          headers: {
            // Still cache a short time even for errors so we don't spam the API
            "Cache-Control": "public, max-age=300, s-maxage=300",
          },
        }
      );
    }

    return NextResponse.json(data, {
      status: 200,
      headers: {
        // Tell browsers + CDNs: cache for 1 hour, serve stale while revalidating for 2 h
        "Cache-Control":
          "public, max-age=3600, s-maxage=3600, stale-while-revalidate=7200",
        // Prevent leaking the API key through CORS if origin doesn't match
        Vary: "Origin",
      },
    });
  } catch (err) {
    console.error("[/api/reviews] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
