"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";

// ── Types ─────────────────────────────────────────────────
interface NotificationData {
  _id: string;
  type: "booking" | "contact";
  title: string;
  subtitle: string;
  whatsappUrl: string;
  data: {
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    customerAddress?: string;
    serviceName?: string;
    bookingDate?: string;
    bookingTime?: string;
    category?: string;
    eventDate?: string;
    message?: string;
    adminUrl?: string;
    bookingId?: string;
  };
  createdAt: string;
}

// ── Polling interval (ms) ─────────────────────────────────
const POLL_INTERVAL = 20_000; // 20 seconds

// ── Detail Row ────────────────────────────────────────────
function Row({ icon, label, value }: { icon: string; label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2.5 border-b last:border-0"
      style={{ borderColor: "rgba(255,255,255,0.06)" }}>
      <span className="text-lg shrink-0 mt-0.5">{icon}</span>
      <div className="min-w-0">
        <p style={{ color: "#9ca0b0", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>
          {label}
        </p>
        <p style={{ color: "#e8e9ed", fontSize: 14, fontWeight: 500, marginTop: 2, wordBreak: "break-word" }}>
          {value}
        </p>
      </div>
    </div>
  );
}

// ── Notification Card (full-screen overlay) ───────────────
function NotificationOverlay({
  notification,
  onDismiss,
  onMarkRead,
}: {
  notification: NotificationData;
  onDismiss: () => void;
  onMarkRead: (id: string) => void;
}) {
  const d = notification.data;
  const isBooking = notification.type === "booking";

  const formattedDate = (dateStr?: string) => {
    if (!dateStr) return undefined;
    try {
      return new Date(dateStr).toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const handleMarkRead = () => {
    onMarkRead(notification._id);
    onDismiss();
  };

  const handleWhatsApp = () => {
    window.open(notification.whatsappUrl, "_blank");
    onMarkRead(notification._id);
    onDismiss();
  };

  const handleViewAdmin = () => {
    if (d.adminUrl) window.open(d.adminUrl, "_self");
    onMarkRead(notification._id);
    onDismiss();
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col"
      style={{
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      {/* Animated pulse ring at top */}
      <div className="flex items-center justify-center pt-10 pb-4">
        <div className="relative flex items-center justify-center">
          <span
            className="absolute h-20 w-20 rounded-full"
            style={{
              background: isBooking
                ? "rgba(217,70,239,0.15)"
                : "rgba(249,115,22,0.15)",
              animation: "ping 1.5s cubic-bezier(0,0,0.2,1) infinite",
            }}
          />
          <span
            className="absolute h-16 w-16 rounded-full"
            style={{
              background: isBooking
                ? "rgba(217,70,239,0.25)"
                : "rgba(249,115,22,0.25)",
              animation: "ping 1.5s cubic-bezier(0,0,0.2,1) 0.4s infinite",
            }}
          />
          <div
            className="relative flex h-14 w-14 items-center justify-center rounded-full text-2xl shadow-2xl"
            style={{
              background: isBooking
                ? "linear-gradient(135deg,#d946ef,#ec4899)"
                : "linear-gradient(135deg,#f97316,#ef4444)",
            }}
          >
            {isBooking ? "🎉" : "📬"}
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="px-5 text-center">
        <p style={{ color: isBooking ? "#d946ef" : "#f97316", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>
          {isBooking ? "New Booking Request" : "New Contact Message"}
        </p>
        <h1 style={{ color: "#fff", fontSize: 20, fontWeight: 900, margin: "6px 0 4px" }}>
          {d.customerName || "New Enquiry"}
        </h1>
        <p style={{ color: "#9ca0b0", fontSize: 13 }}>
          {notification.subtitle}
        </p>
        <p style={{ color: "#5f6374", fontSize: 11, marginTop: 4 }}>
          {new Date(notification.createdAt).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          })}
          {" · "}
          {new Date(notification.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          })}
        </p>
      </div>

      {/* Details card */}
      <div className="mx-4 mt-5 flex-1 overflow-y-auto rounded-2xl"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="p-4">
          {/* Contact info */}
          <Row icon="👤" label="Name" value={d.customerName} />
          <Row icon="📞" label="Phone" value={d.customerPhone} />
          <Row icon="📧" label="Email" value={d.customerEmail} />
          <Row icon="📍" label="Address" value={d.customerAddress} />

          {/* Booking-specific */}
          {isBooking && (
            <>
              <Row icon="🎂" label="Service" value={d.serviceName} />
              <Row icon="📅" label="Date" value={formattedDate(d.bookingDate)} />
              <Row icon="⏰" label="Time" value={d.bookingTime} />
            </>
          )}

          {/* Contact-specific */}
          {!isBooking && (
            <>
              <Row icon="🎊" label="Occasion" value={d.category} />
              <Row icon="📅" label="Event Date" value={formattedDate(d.eventDate)} />
            </>
          )}

          <Row icon="💬" label="Message" value={d.message} />
        </div>
      </div>

      {/* Action buttons */}
      <div className="mx-4 mt-4 mb-6 flex flex-col gap-3">
        {/* WhatsApp - primary */}
        <button
          onClick={handleWhatsApp}
          className="flex items-center justify-center gap-2.5 rounded-xl py-4 text-sm font-bold text-white transition-transform active:scale-[0.97]"
          style={{ background: "#25D366", boxShadow: "0 4px 20px rgba(37,211,102,0.4)" }}
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          Reply on WhatsApp
        </button>

        {/* View in admin */}
        {d.adminUrl && (
          <button
            onClick={handleViewAdmin}
            className="flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-transform active:scale-[0.97]"
            style={{
              background: "rgba(217,70,239,0.12)",
              border: "1px solid rgba(217,70,239,0.3)",
              color: "#d946ef",
            }}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            View Full Details in Admin
          </button>
        )}

        {/* Dismiss */}
        <button
          onClick={handleMarkRead}
          className="rounded-xl py-3 text-sm font-medium transition-transform active:scale-[0.97]"
          style={{ color: "#5f6374" }}
        >
          Dismiss
        </button>
      </div>

      <style jsx global>{`
        @keyframes ping {
          75%, 100% { transform: scale(1.8); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

// ── Badge on document title ───────────────────────────────
function updateDocTitle(count: number, original: string) {
  document.title = count > 0 ? `(${count}) ${original}` : original;
}

// ── Main polling component ────────────────────────────────
export default function NotificationAlert() {
  const [queue, setQueue] = useState<NotificationData[]>([]);
  const [visible, setVisible] = useState<NotificationData | null>(null);
  const seenIds = useRef<Set<string>>(new Set());
  const originalTitle = useRef("");
  const pathname = usePathname();

  // Persist original document title
  useEffect(() => {
    originalTitle.current = document.title;
  }, []);

  const fetchUnread = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications?unread=1&limit=10", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data: { notifications: NotificationData[]; unreadCount: number } =
        await res.json();

      // Only enqueue truly new ones (not seen in this session)
      const fresh = data.notifications.filter(
        (n) => !seenIds.current.has(n._id)
      );

      if (fresh.length > 0) {
        // Mark as seen so we don't alert twice
        fresh.forEach((n) => seenIds.current.add(n._id));

        setQueue((prev) => [...prev, ...fresh]);
        updateDocTitle(data.unreadCount, originalTitle.current);

        // Vibrate (Capacitor WebView supports this)
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate([300, 100, 300, 100, 300]);
        }
      }
    } catch {
      // Silently ignore fetch errors (offline, etc.)
    }
  }, []);

  // Kick off polling
  useEffect(() => {
    // Initial fetch after 3s (let page load settle)
    const initTimer = setTimeout(fetchUnread, 3000);
    const interval = setInterval(fetchUnread, POLL_INTERVAL);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [fetchUnread]);

  // Show next in queue
  useEffect(() => {
    if (!visible && queue.length > 0) {
      setVisible(queue[0]);
      setQueue((prev) => prev.slice(1));
    }
  }, [queue, visible]);

  const markRead = useCallback(async (id: string) => {
    try {
      await fetch(`/api/admin/notifications/${id}`, { method: "PATCH" });
    } catch {}
  }, []);

  const handleDismiss = useCallback(() => {
    setVisible(null);
    updateDocTitle(0, originalTitle.current);
  }, []);

  if (!visible) return null;

  return (
    <NotificationOverlay
      notification={visible}
      onDismiss={handleDismiss}
      onMarkRead={markRead}
    />
  );
}
