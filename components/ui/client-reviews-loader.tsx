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
      className="flex gap-3.5 overflow-x-auto px-1 pb-3"
      style={{ scrollSnapType: "x mandatory" }}
      aria-hidden
    >
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-48 w-[min(86vw,320px)] shrink-0 animate-pulse rounded-2xl bg-(--pf-surface)"
          style={{ scrollSnapAlign: "start" }}
        />
      ))}
    </div>
  ),
  ssr: false,
});

export default ClientReviews;
