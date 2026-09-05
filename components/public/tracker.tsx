"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export interface TrackPayload {
  path: string;
  serviceId: string | null;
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
    let serviceId = null;
    let categorySlug = "";
    let themeSlug = "";

    // Naive extraction for demo purposes — you might need to adjust this 
    // based on actual dynamic route structures (e.g., /services/[id])
    if (pathname.startsWith("/services/")) {
      serviceId = pathParts[2];
    } else if (pathname.startsWith("/category/")) {
      categorySlug = pathParts[2];
    } else if (pathname.startsWith("/kids-theme/")) {
      themeSlug = pathParts[2];
    }

    const view = {
      path: pathname,
      serviceId: serviceId && serviceId.length === 24 ? serviceId : null,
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
