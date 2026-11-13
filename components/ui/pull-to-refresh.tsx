"use client";

import { useEffect, useRef, useState } from "react";

const REFRESH_THRESHOLD = 72;
const MAX_PULL_DISTANCE = 120;

export default function PullToRefresh({ children }: { children: React.ReactNode }) {
  const startY = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const handleTouchStart = (event: TouchEvent) => {
      if (window.scrollY === 0 && !isRefreshing) {
        startY.current = event.touches[0]?.clientY ?? null;
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (startY.current === null || isRefreshing || window.scrollY > 0) return;
      const currentY = event.touches[0]?.clientY ?? startY.current;
      const distance = Math.min(Math.max(currentY - startY.current, 0), MAX_PULL_DISTANCE);
      if (distance > 0) {
        event.preventDefault();
        setPullDistance(distance);
      }
    };

    const handleTouchEnd = () => {
      if (startY.current === null) return;
      const shouldRefresh = pullDistance >= REFRESH_THRESHOLD;
      startY.current = null;
      setPullDistance(0);

      if (shouldRefresh) {
        setIsRefreshing(true);
        window.location.reload();
      }
    };

    document.addEventListener("touchstart", handleTouchStart, { passive: true });
    document.addEventListener("touchmove", handleTouchMove, { passive: false });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });
    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isRefreshing, pullDistance]);

  const progress = Math.min(pullDistance / REFRESH_THRESHOLD, 1);

  return (
    <>
      <div
        className="pointer-events-none fixed left-1/2 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 -translate-x-1/2 transition-opacity"
        style={{ opacity: pullDistance > 0 || isRefreshing ? 1 : 0 }}
        aria-hidden={pullDistance === 0 && !isRefreshing}
      >
        <div className="pull-refresh-indicator">
          <span
            className={`inline-block h-4 w-4 rounded-full border-2 border-(--pf-accent) border-t-transparent ${
              isRefreshing ? "animate-spin" : ""
            }`}
            style={!isRefreshing ? { transform: `rotate(${progress * 360}deg)` } : undefined}
          />
          {isRefreshing ? "Refreshing…" : progress >= 1 ? "Release to refresh" : "Pull to refresh"}
        </div>
      </div>
      {children}
    </>
  );
}
