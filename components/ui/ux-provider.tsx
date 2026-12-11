"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import SafeImage from "./safe-image";
import { getWhatsAppUrl } from "@/config/site-config";
import type { ISiteConfig } from "@/types";

export interface WishlistItem {
  id: string;
  slug: string;
  title: string;
  priceActual: number;
  priceDiscounted: number;
  imageUrl?: string;
}

export const KOLKATA_NEIGHBORHOODS = [
  "Bagbazar",
  "Salt Lake",
  "New Town",
  "Ballygunge",
  "Park Street",
  "Howrah",
];

interface UXContextValue {
  location: string;
  setLocation: (area: string) => void;
  wishlist: WishlistItem[];
  isSaved: (id: string) => boolean;
  toggleWishlist: (item: WishlistItem) => void;
  removeWishlist: (id: string) => void;
  showToast: (message: string) => void;
  openLocationSheet: () => void;
  openWishlistSheet: () => void;
  openWhatsAppQuoteSheet: (customInitialMessage?: string) => void;
}

const UXContext = createContext<UXContextValue | undefined>(undefined);

const WISHLIST_STORAGE_KEY = "partyfly_wishlist_v1";
const LOCATION_STORAGE_KEY = "partyfly_location_v1";

function formatINR(price: number): string {
  const numericPrice = typeof price === "number" && !isNaN(price) ? price : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(numericPrice);
}

export function UXProvider({
  children,
  config,
}: {
  children: ReactNode;
  config?: ISiteConfig | null;
}) {
  const [location, setLocationState] = useState<string>("Bagbazar");
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [activeSheet, setActiveSheet] = useState<"location" | "wishlist" | "whatsapp" | null>(null);
  const [waMessage, setWaMessage] = useState<string>("");
  const [waUnavailable, setWaUnavailable] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const defaultWaMessage = useMemo(() => {
    const wa = config?.contact?.whatsapp;
    const configured = typeof wa === "object" ? wa?.defaultMessage?.trim() : "";
    return (
      configured ||
      `Hi PartyFly! I'd like to inquire about event decoration in ${location}, Kolkata.`
    );
  }, [config, location]);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const savedLoc = localStorage.getItem(LOCATION_STORAGE_KEY);
      if (savedLoc && KOLKATA_NEIGHBORHOODS.includes(savedLoc)) {
        setLocationState(savedLoc);
      }
      const savedWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWish) {
        const parsed = JSON.parse(savedWish);
        if (Array.isArray(parsed)) {
          setWishlist(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Close sheet on Escape
  useEffect(() => {
    if (!activeSheet) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveSheet(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSheet]);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMsg(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 2300);
  }, []);

  const setLocation = useCallback(
    (area: string) => {
      setLocationState(area);
      try {
        localStorage.setItem(LOCATION_STORAGE_KEY, area);
      } catch {
        // Ignore storage errors
      }
      setActiveSheet(null);
      showToast(`Location updated to ${area}, Kolkata`);
    },
    [showToast]
  );

  const isSaved = useCallback(
    (id: string) => wishlist.some((item) => item.id === id),
    [wishlist]
  );

  const persistWishlist = useCallback((next: WishlistItem[]) => {
    setWishlist(next);
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleWishlist = useCallback(
    (item: WishlistItem) => {
      const exists = wishlist.some((w) => w.id === item.id);
      if (exists) {
        persistWishlist(wishlist.filter((w) => w.id !== item.id));
        showToast("Removed from Saved Setups");
      } else {
        persistWishlist([item, ...wishlist]);
        showToast("Saved to Wishlist");
      }
    },
    [wishlist, persistWishlist, showToast]
  );

  const removeWishlist = useCallback(
    (id: string) => {
      persistWishlist(wishlist.filter((w) => w.id !== id));
      showToast("Removed from Saved Setups");
    },
    [wishlist, persistWishlist, showToast]
  );

  const openLocationSheet = useCallback(() => setActiveSheet("location"), []);
  const openWishlistSheet = useCallback(() => setActiveSheet("wishlist"), []);

  const openWhatsAppQuoteSheet = useCallback(
    (customInitialMessage?: string) => {
      setWaUnavailable(false);
      setWaMessage(customInitialMessage?.trim() ? customInitialMessage : defaultWaMessage);
      setActiveSheet("whatsapp");
    },
    [defaultWaMessage]
  );

  const handleSendWhatsApp = useCallback(() => {
    const finalMessage = waMessage.trim() || defaultWaMessage;
    const url = getWhatsAppUrl(config, finalMessage);
    if (!url || url === "#") {
      setWaUnavailable(true);
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
    setActiveSheet(null);
    showToast("Opening WhatsApp with your message!");
  }, [waMessage, defaultWaMessage, config, showToast]);

  return (
    <UXContext.Provider
      value={{
        location,
        setLocation,
        wishlist,
        isSaved,
        toggleWishlist,
        removeWishlist,
        showToast,
        openLocationSheet,
        openWishlistSheet,
        openWhatsAppQuoteSheet,
      }}
    >
      {children}

      {/* Floating Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-[84px] md:bottom-8 left-1/2 -translate-x-1/2 z-[90] rounded-full bg-gray-900 text-white text-xs font-medium px-4 py-2.5 shadow-xl whitespace-nowrap transition-all duration-200 ${
          toastMsg ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        }`}
      >
        {toastMsg || ""}
      </div>

      {/* Bottom Sheet / Modal Overlay */}
      {activeSheet && (
        <div
          className="fixed inset-0 z-[85] bg-black/45 backdrop-blur-[2px] flex items-end md:items-center md:justify-center animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveSheet(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              activeSheet === "location"
                ? "Select Kolkata Area"
                : activeSheet === "whatsapp"
                  ? "Quick Custom Quote"
                  : "Saved Setups"
            }
            className="w-full md:max-w-md max-h-[85vh] bg-[var(--pf-surface)] rounded-t-3xl md:rounded-3xl shadow-2xl border-t md:border border-[var(--pf-border)] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-250"
          >
            {/* Drag Handle (Mobile) */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0 md:hidden">
              <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
            </div>

            {activeSheet === "location" && (
              <div className="px-4 pb-6 pt-3 md:p-5 overflow-y-auto">
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-[16px] font-bold text-[var(--pf-text)]">
                    Select Kolkata Area
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    aria-label="Close"
                    className="hidden md:flex h-8 w-8 items-center justify-center rounded-full text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-alt)]"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-[12px] text-[var(--pf-text-secondary)] mb-4">
                  Check same-day decorator availability near you.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {KOLKATA_NEIGHBORHOODS.map((area) => {
                    const selected = location === area;
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => setLocation(area)}
                        className={`py-2.5 px-3 rounded-xl border text-left text-[13px] font-semibold transition flex items-center justify-between active:scale-[0.98] ${
                          selected
                            ? "bg-[var(--pf-accent-soft)] border-[var(--pf-accent)] text-[var(--pf-accent)]"
                            : "bg-[var(--pf-surface)] border-[var(--pf-border)] text-[var(--pf-text)] hover:bg-[var(--pf-bg-alt)]"
                        }`}
                      >
                        <span>{area}</span>
                        {selected && <span>✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeSheet === "wishlist" && (
              <div className="px-4 pb-6 pt-3 md:p-5 overflow-y-auto">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[16px] font-bold text-[var(--pf-text)]">
                    Saved Setups ({wishlist.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    aria-label="Close"
                    className="h-8 w-8 flex items-center justify-center rounded-full text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-alt)]"
                  >
                    ✕
                  </button>
                </div>

                {wishlist.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-[13px] text-[var(--pf-text-secondary)] mb-4">
                      Tap the heart icon on any setup to save it here.
                    </p>
                    <Link
                      href="/services"
                      onClick={() => setActiveSheet(null)}
                      className="inline-flex items-center justify-center rounded-full bg-[var(--pf-accent)] px-4 py-2 text-xs font-semibold text-white shadow-sm"
                    >
                      Explore Setups
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {wishlist.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 p-2 rounded-2xl bg-[var(--pf-bg)] border border-[var(--pf-border)]"
                      >
                        <Link
                          href={`/services/${item.slug}`}
                          onClick={() => setActiveSheet(null)}
                          className="relative w-16 h-12 rounded-xl overflow-hidden shrink-0 bg-[var(--pf-bg-alt)]"
                        >
                          <SafeImage
                            src={item.imageUrl || ""}
                            alt={item.title}
                            fill
                            sizes="64px"
                            fallbackTitle={item.title}
                            useBrandCardFallback={true}
                            className="h-full w-full object-cover"
                          />
                        </Link>
                        <Link
                          href={`/services/${item.slug}`}
                          onClick={() => setActiveSheet(null)}
                          className="flex-1 min-w-0"
                        >
                          <div className="text-[13px] font-semibold text-[var(--pf-text)] truncate">
                            {item.title}
                          </div>
                          <div className="text-[12px] font-bold text-[var(--pf-text)]">
                            {formatINR(item.priceDiscounted)}{" "}
                            {item.priceActual > item.priceDiscounted && (
                              <span className="text-[11px] font-normal text-[var(--pf-text-muted)] line-through">
                                {formatINR(item.priceActual)}
                              </span>
                            )}
                          </div>
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeWishlist(item.id)}
                          className="text-xs font-medium text-[var(--pf-text-muted)] hover:text-[var(--pf-accent)] px-2 py-1 shrink-0 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeSheet === "whatsapp" && (
              <div className="px-4 pb-6 pt-3 md:p-5 overflow-y-auto">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                      WA
                    </div>
                    <div>
                      <h2 className="text-[16px] font-bold text-[var(--pf-text)]">
                        Quick Custom Quote
                      </h2>
                      <p className="text-[11.5px] text-[var(--pf-text-secondary)]">
                        Replies in under 5 mins • {location}, Kolkata
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    aria-label="Close"
                    className="h-8 w-8 flex items-center justify-center rounded-full text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-alt)]"
                  >
                    ✕
                  </button>
                </div>

                <label htmlFor="wa-custom-msg" className="sr-only">
                  WhatsApp message
                </label>
                <textarea
                  id="wa-custom-msg"
                  rows={3}
                  value={waMessage}
                  onChange={(e) => setWaMessage(e.target.value)}
                  placeholder={`Hi PartyFly, I need a setup in ${location}, Kolkata...`}
                  className="w-full p-3 rounded-xl bg-[var(--pf-bg)] border border-[var(--pf-border)] text-[13px] text-[var(--pf-text)] placeholder:text-[var(--pf-text-muted)] focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10 mb-2 resize-none"
                />

                {waMessage !== defaultWaMessage && (
                  <div className="flex justify-end mb-3">
                    <button
                      type="button"
                      onClick={() => setWaMessage(defaultWaMessage)}
                      className="text-[11.5px] font-semibold text-[var(--pf-accent)] hover:underline"
                    >
                      Use default message
                    </button>
                  </div>
                )}

                {waUnavailable && (
                  <div
                    role="alert"
                    className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-[var(--pf-text)]"
                  >
                    <p className="font-semibold">WhatsApp Currently Unavailable</p>
                    <p className="mt-0.5 text-[var(--pf-text-secondary)]">
                      Please try again later or reach out via our{" "}
                      <Link
                        href="/contact"
                        onClick={() => setActiveSheet(null)}
                        className="font-semibold text-[var(--pf-accent)] underline"
                      >
                        contact page
                      </Link>
                      .
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[13.5px] font-bold active:scale-[0.98] transition flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>Start WhatsApp Chat</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </UXContext.Provider>
  );
}

export function useUX(): UXContextValue {
  const ctx = useContext(UXContext);
  if (!ctx) {
    throw new Error("useUX must be used within a UXProvider");
  }
  return ctx;
}
