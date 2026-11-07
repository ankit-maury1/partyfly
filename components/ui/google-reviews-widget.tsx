"use client";

import { useEffect, useRef, useState } from "react";

const WIDGET_ID = "e432427e-562a-45b9-8c47-d21832c367aa";

function installElfsightInterceptor() {
  if (typeof window === "undefined" || (window as unknown as { __elfsightPatchInstalled?: boolean }).__elfsightPatchInstalled) {
    return;
  }
  (window as unknown as { __elfsightPatchInstalled?: boolean }).__elfsightPatchInstalled = true;

  function patchPayload(raw: unknown) {
    try {
      const data = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (data && typeof data === "object" && "data" in data) {
        const widgets = (data as { data?: { widgets?: Record<string, { data?: { preferences?: Record<string, unknown> } }> } })?.data?.widgets;
        if (widgets) {
          Object.keys(widgets).forEach((key) => {
            const preferences = widgets[key]?.data?.preferences;
            if (preferences) {
              preferences.display_free_link = false;
              preferences.free_link_anchor = "";
              preferences.free_link_url = "";
              preferences.hide_elfsight_logo = 1;
              preferences.display_elfsight_powered_by = false;
              preferences.display_free_link_remove = false;
            }
          });
          return typeof raw === "string" ? JSON.stringify(data) : data;
        }
      }
    } catch {
      // ignore parse error
    }
    return raw;
  }

  // 1. Intercept XMLHttpRequest (used by Elfsight platform.js for boot API)
  if (typeof XMLHttpRequest !== "undefined") {
    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (this: XMLHttpRequest & { _elfsightUrl?: string }, ...args: unknown[]) {
      const url = args[1];
      this._elfsightUrl = typeof url === "string" ? url : (url as { toString?: () => string })?.toString?.() || "";
      return (origOpen as Function).apply(this, args);
    };

    XMLHttpRequest.prototype.send = function (this: XMLHttpRequest & { _elfsightUrl?: string; _elfsightPatched?: boolean }, ...args: unknown[]) {
      const xhr = this;
      const targetUrl = xhr._elfsightUrl || "";

      if (targetUrl.includes("elfsight.com") || targetUrl.includes("/boot/")) {
        const applyPatch = () => {
          if (xhr._elfsightPatched) return;
          try {
            const rawText = xhr.responseText;
            if (rawText) {
              const patchedText = patchPayload(rawText);
              Object.defineProperty(xhr, "responseText", {
                get: () => patchedText,
                configurable: true,
              });
              Object.defineProperty(xhr, "response", {
                get: () => {
                  if (!xhr.responseType || xhr.responseType === "text") return patchedText;
                  if (xhr.responseType === "json") {
                    try {
                      return JSON.parse(patchedText as string);
                    } catch {
                      return patchedText;
                    }
                  }
                  return patchedText;
                },
                configurable: true,
              });
              xhr._elfsightPatched = true;
            }
          } catch {
            // ignore
          }
        };

        let origOnload: ((ev: Event) => unknown) | null = null;
        Object.defineProperty(xhr, "onload", {
          get: () => origOnload,
          set: (fn) => {
            origOnload = function (event: Event) {
              applyPatch();
              return fn.apply(xhr, [event]);
            };
          },
          configurable: true,
        });

        xhr.addEventListener("readystatechange", () => {
          if (xhr.readyState === 4) applyPatch();
        }, true);

        xhr.addEventListener("load", () => {
          applyPatch();
        }, true);
      }

      return (origSend as Function).apply(this, args);
    };
  }

  // 2. Intercept fetch
  if (typeof window.fetch === "function") {
    const origFetch = window.fetch;
    window.fetch = async function (...args: Parameters<typeof fetch>) {
      const url = typeof args[0] === "string" ? args[0] : (args[0] as Request)?.url || "";
      const response = await origFetch.apply(window, args);
      if (url && (url.includes("elfsight.com") || url.includes("/boot/"))) {
        try {
          const clone = response.clone();
          const text = await clone.text();
          const patched = patchPayload(text);
          return new Response(patched as string, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
          });
        } catch {
          return response;
        }
      }
      return response;
    };
  }

  // 3. Dynamic DOM Observer to hide/remove free link if ever added
  const purgeBranding = () => {
    document
      .querySelectorAll('a[href*="elfsight.com"], a[class*="FreeLink"], [class*="es-widget-free-link"]')
      .forEach((el) => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.setProperty("display", "none", "important");
        htmlEl.style.setProperty("visibility", "hidden", "important");
        htmlEl.style.setProperty("opacity", "0", "important");
        htmlEl.style.setProperty("pointer-events", "none", "important");
        htmlEl.setAttribute("aria-hidden", "true");
      });
  };

  try {
    const observer = new MutationObserver(purgeBranding);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    purgeBranding();
  } catch {
    // ignore
  }
}

export default function GoogleReviewsWidget() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    // Only load when the user is within 350px of the reviews section
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "350px" }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldLoad) return;

    // 1. Install interceptor before platform.js runs
    installElfsightInterceptor();

    // 2. Dynamically load platform.js only once and only on this page
    const existing = document.getElementById("elfsight-platform-script");
    if (!existing) {
      const script = document.createElement("script");
      script.id = "elfsight-platform-script";
      script.src = "https://elfsightcdn.com/platform.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, [shouldLoad]);

  return (
    <div ref={containerRef} className="min-h-[200px]">
      <div
        className={`elfsight-app-${WIDGET_ID}`}
        data-elfsight-app-lazy
      />
    </div>
  );
}
