/* Skeleton loading primitives for all pages.
   These are server components — they don't need "use client". */

interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

export function Skeleton({ className = "", style }: SkeletonProps) {
  return <div className={`skeleton ${className}`} style={style} />;
}

/* ── Service Card Skeleton ─────────────────────────────── */
export function ServiceCardSkeleton() {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl
                 border border-[var(--pf-border)] bg-[var(--pf-surface)]"
    >
      {/* Image area */}
      <div className="skeleton aspect-[16/10] w-full sm:aspect-[4/3]" style={{ borderRadius: 0 }} />

      {/* Content */}
      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:gap-3 sm:p-5">
        <Skeleton className="skeleton-title" style={{ width: "75%" }} />
        <Skeleton className="skeleton-text" style={{ width: "100%" }} />
        <Skeleton className="skeleton-text" style={{ width: "85%" }} />

        {/* Feature pills */}
        <div className="flex gap-1.5">
          <Skeleton style={{ width: 60, height: 20, borderRadius: 6 }} />
          <Skeleton style={{ width: 80, height: 20, borderRadius: 6 }} />
          <Skeleton style={{ width: 50, height: 20, borderRadius: 6 }} />
        </div>

        {/* Meta row */}
        <div className="mt-auto flex gap-4 pt-1">
          <Skeleton style={{ width: 70, height: 14 }} />
          <Skeleton style={{ width: 60, height: 14 }} />
        </div>
      </div>

      {/* Footer / Price */}
      <div className="flex items-center justify-between border-t border-[var(--pf-border)] px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex items-baseline gap-2">
          <Skeleton style={{ width: 80, height: 22 }} />
          <Skeleton style={{ width: 50, height: 14 }} />
        </div>
        <Skeleton style={{ width: 64, height: 32, borderRadius: 9999 }} />
      </div>
    </div>
  );
}

/* ── Hero Skeleton ─────────────────────────────────────── */
export function HeroSkeleton() {
  return (
    <div className="relative w-full overflow-hidden" style={{ height: "85vh", minHeight: 400 }}>
      <div className="skeleton h-full w-full" style={{ borderRadius: 0 }} />

      {/* Overlay content skeleton */}
      <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 lg:p-16">
        <Skeleton style={{ width: 100, height: 24, borderRadius: 9999, marginBottom: 16 }} />
        <Skeleton style={{ width: "70%", height: 40, marginBottom: 12 }} />
        <Skeleton style={{ width: "50%", height: 40, marginBottom: 20 }} />
        <Skeleton style={{ width: "80%", maxWidth: 500, height: 18, marginBottom: 24 }} />
        <div className="flex gap-4">
          <Skeleton style={{ width: 160, height: 48, borderRadius: 12 }} />
          <Skeleton style={{ width: 160, height: 48, borderRadius: 12 }} />
        </div>
      </div>
    </div>
  );
}

/* ── Section Header Skeleton ───────────────────────────── */
export function SectionHeaderSkeleton() {
  return (
    <div className="text-center mb-8 sm:mb-12">
      <Skeleton className="mx-auto" style={{ width: 100, height: 14, marginBottom: 12 }} />
      <Skeleton className="mx-auto" style={{ width: 280, height: 32, marginBottom: 8 }} />
      <Skeleton className="mx-auto" style={{ width: 400, maxWidth: "80%", height: 16 }} />
    </div>
  );
}

/* ── Category Card Skeleton ────────────────────────────── */
export function CategoryCardSkeleton() {
  return (
    <div
      className="flex flex-col items-center gap-3 rounded-2xl
                 border border-[var(--pf-border)] bg-[var(--pf-surface)]
                 p-6"
    >
      <Skeleton className="skeleton-avatar" style={{ width: 56, height: 56 }} />
      <Skeleton style={{ width: 80, height: 18 }} />
      <Skeleton style={{ width: 120, height: 12 }} />
    </div>
  );
}

/* ── Service Detail Skeleton ───────────────────────────── */
export function ServiceDetailSkeleton() {
  return (
    <div>
      {/* Hero image */}
      <div className="skeleton w-full" style={{ height: "55vh", minHeight: 320, borderRadius: 0 }} />

      {/* Content */}
      <div className="px-5 pt-8 pb-20 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_380px] lg:gap-12">
          {/* Left column */}
          <div className="space-y-10">
            <div>
              <Skeleton style={{ width: "40%", height: 28, marginBottom: 16 }} />
              <Skeleton style={{ width: "100%", height: 16, marginBottom: 8 }} />
              <Skeleton style={{ width: "90%", height: 16, marginBottom: 8 }} />
              <Skeleton style={{ width: "75%", height: 16 }} />
            </div>

            <div>
              <Skeleton style={{ width: "30%", height: 24, marginBottom: 20 }} />
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} style={{ height: 56, borderRadius: 12 }} />
                ))}
              </div>
            </div>
          </div>

          {/* Right column — price card */}
          <div>
            <div
              className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-6"
            >
              <Skeleton style={{ width: 80, height: 14, marginBottom: 8 }} />
              <Skeleton style={{ width: 160, height: 40, marginBottom: 12 }} />
              <Skeleton style={{ width: 100, height: 16, marginBottom: 24 }} />

              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex justify-between">
                    <Skeleton style={{ width: 60, height: 14 }} />
                    <Skeleton style={{ width: 100, height: 14 }} />
                  </div>
                ))}
              </div>

              <div className="mt-6 space-y-3">
                <Skeleton style={{ width: "100%", height: 48, borderRadius: 12 }} />
                <Skeleton style={{ width: "100%", height: 48, borderRadius: 12 }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Home Page Loading Skeleton ─────────────────────────── */
export function HomePageSkeleton() {
  return (
    <div>
      <HeroSkeleton />

      {/* Categories */}
      <div className="px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <SectionHeaderSkeleton />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <CategoryCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>

      {/* Featured Services */}
      <div className="px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <SectionHeaderSkeleton />
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <ServiceCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Services Listing Skeleton ─────────────────────────── */
export function ServicesListingSkeleton() {
  return (
    <div className="min-h-screen px-5 pt-12 pb-20 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <SectionHeaderSkeleton />

        <div className="mt-8">
          <div className="mb-6 flex items-center gap-3 sm:mb-8">
            <Skeleton style={{ width: 24, height: 24, borderRadius: 6 }} />
            <Skeleton style={{ width: 140, height: 20 }} />
          </div>
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <ServiceCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Booking Form Skeleton — matches hero + sliding card layout ─────────────── */
export function BookingSkeleton() {
  return (
    <div className="min-h-screen">
      {/* Mobile: hero image skeleton */}
      <div className="skeleton h-[52vw] min-h-[220px] max-h-[380px] w-full lg:hidden" style={{ borderRadius: 0 }} />

      {/* Mobile: sliding card */}
      <div className="relative z-10 -mt-10 rounded-t-[2rem] bg-[var(--pf-bg)] px-5 pt-6 pb-28 lg:hidden">
        <Skeleton style={{ width: 80, height: 20, borderRadius: 9999, marginBottom: 10 }} />
        <Skeleton style={{ width: "80%", height: 28, marginBottom: 8 }} />
        <Skeleton style={{ width: "60%", height: 28, marginBottom: 12 }} />
        <div className="flex gap-3 mb-4">
          <Skeleton style={{ width: 90, height: 14 }} />
          <Skeleton style={{ width: 70, height: 14 }} />
        </div>
        <div className="border-t border-[var(--pf-border)] my-4" />
        <Skeleton style={{ width: 180, height: 22, marginBottom: 6 }} />
        <Skeleton style={{ width: 240, height: 14, marginBottom: 24 }} />
        <div className="grid gap-5 sm:grid-cols-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton style={{ width: 80, height: 12 }} />
              <Skeleton style={{ height: 48, borderRadius: 12 }} />
            </div>
          ))}
        </div>
        <div className="mt-6 pt-5 border-t border-[var(--pf-border)] flex flex-col items-center gap-4">
          <Skeleton style={{ width: "100%", maxWidth: 384, height: 56, borderRadius: 12 }} />
          <Skeleton style={{ width: 180, height: 12 }} />
        </div>
      </div>

      {/* Desktop: two-column */}
      <div className="hidden lg:flex min-h-screen">
        <div className="skeleton w-[42%] shrink-0" style={{ borderRadius: 0 }} />
        <div className="flex-1 px-10 py-12 xl:px-16">
          <Skeleton style={{ width: 260, height: 32, marginBottom: 10 }} />
          <Skeleton style={{ width: 320, height: 16, marginBottom: 32 }} />
          <div className="grid gap-5 sm:grid-cols-2 max-w-lg">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Skeleton style={{ width: 80, height: 12 }} />
                <Skeleton style={{ height: 48, borderRadius: 12 }} />
              </div>
            ))}
          </div>
          <div className="mt-6 pt-5 border-t border-[var(--pf-border)] flex flex-col gap-4 max-w-lg">
            <Skeleton style={{ height: 56, borderRadius: 12 }} />
            <Skeleton style={{ width: 180, height: 12, alignSelf: "center" }} />
          </div>
        </div>
      </div>
    </div>
  );
}
