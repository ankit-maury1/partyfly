"use client";

import dynamic from "next/dynamic";

/**
 * Thin Client Component shell — owns the `ssr: false` dynamic import.
 * `ssr: false` is only valid inside Client Components (not Server Components),
 * so this wrapper is what page.tsx imports instead of using dynamic() directly.
 */
const ClientReviews = dynamic(() => import("@/components/ui/client-reviews"), {
  loading: () => (
    <div
      className="grid gap-4"
      style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))" }}
      aria-hidden
    >
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-48 w-full animate-pulse rounded-2xl bg-(--pf-surface)" />
      ))}
    </div>
  ),
  ssr: false,
});

export default ClientReviews;
