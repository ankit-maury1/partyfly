"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export interface TrackPayload {
  path: string;
  serviceId: string | null;
  serviceSlug: string;
  categorySlug: string;
  themeSlug: string;
  referrer: string;
}

// Array to store page views temporarily before sending
let queue: TrackPayload[] = [];
let timeout: NodeJS.Timeout | null = null;

export default function Tracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialized = useRef(false);

  useEffect(() => {
    // Only track in production or if explicitly testing
    // if (process.env.NODE_ENV !== "production") return;

    if (!initialized.current) {
      initialized.current = true;
    }

    // Extract metadata from URL path
    const pathParts = pathname.split("/");
    const serviceId: string | null = null;
    let serviceSlug = "";
    const categorySlug = searchParams.get("category") || "";
    let themeSlug = searchParams.get("theme") || "";

    if (pathname.startsWith("/services/")) {
      serviceSlug = pathParts[2] || "";
    } else if (pathname.startsWith("/themes/")) {
      themeSlug = pathParts[2] || themeSlug;
    }

    const view = {
      path: pathname,
      serviceId,
      serviceSlug,
      categorySlug,
      themeSlug,
      referrer: document.referrer,
    };

    queue.push(view);

    // Debounce the actual API call (send in batches)
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      if (queue.length === 0) return;
      
      const batch = [...queue];
      queue = []; // clear queue
      
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(batch),
      }).catch(() => {
        // Silently fail
      });
    }, 2000); // 2-second debounce
  }, [pathname, searchParams]);

  return null;
}
