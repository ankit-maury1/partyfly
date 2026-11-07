"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { IoLogoWhatsapp } from "react-icons/io5";
import { formatPhoneDisplay, formatPhoneTel } from "@/lib/phone";
import {
  MdClose,
  MdCalendarToday,
  MdAccessTime,
  MdPhone,
  MdOpenInNew,
  MdArrowForward,
  MdDoneAll,
  MdCelebration,
  MdEmail,
} from "react-icons/md";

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

// ── Web Audio Chime Generator (No external audio files required) ──
function playNotificationSound() {
  try {
    const AudioContextClass =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    // Pleasant two-tone chime (E5 to A5)
    osc.frequency.setValueAtTime(659.25, now);
    osc.frequency.setValueAtTime(880, now + 0.12);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.5);
  } catch {
    // Ignore audio autoplay policy restrictions if blocked
  }
}

// ── Polling interval (ms) ─────────────────────────────────
const POLL_INTERVAL = 20_000; // 20 seconds

export default function NotificationAlert() {
  const router = useRouter();
  const pathname = usePathname();
  const [queue, setQueue] = useState<NotificationData[]>([]);
  const [current, setCurrent] = useState<NotificationData | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const seenIds = useRef<Set<string>>(new Set());
  const originalTitle = useRef("");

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

      const fresh = (data.notifications || []).filter(
        (n) => !seenIds.current.has(n._id)
      );

      if (fresh.length > 0) {
        fresh.forEach((n) => seenIds.current.add(n._id));

        setQueue((prev) => {
          const combined = [...prev, ...fresh];
          return combined;
        });

        // Update document title
        if (data.unreadCount > 0) {
          document.title = `🔔 (${data.unreadCount}) New Booking! — PartyFly`;
        }

        // Play gentle audio & vibrate on mobile devices
        playNotificationSound();
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate([200, 100, 200]);
        }
      }
    } catch {
      // Silently ignore fetch errors
    }
  }, []);

  // Periodic polling
  // useEffect(() => {
  //   const initTimer = setTimeout(fetchUnread, 2500);
  //   const interval = setInterval(fetchUnread, POLL_INTERVAL);
  //   return () => {
  //     clearTimeout(initTimer);
  //     clearInterval(interval);
  //   };
  // }, [fetchUnread]);

  // // Set current visible notification
  // useEffect(() => {
  //   if (!current && queue.length > 0) {
  //     setCurrent(queue[0]);
  //   }
  // }, [queue, current]);

  const markRead = useCallback(async (id: string) => {
    try {
      await fetch(`/api/admin/notifications/${id}`, { method: "PATCH" });
    } catch {}
  }, []);

  const handleDismissCurrent = useCallback(() => {
    if (!current) return;
    markRead(current._id);

    setQueue((prev) => {
      const nextQueue = prev.filter((n) => n._id !== current._id);
      setCurrent(nextQueue.length > 0 ? nextQueue[0] : null);
      if (nextQueue.length === 0) {
        document.title = originalTitle.current || "PartyFly Admin";
      }
      return nextQueue;
    });
  }, [current, markRead]);

  const handleDismissAll = useCallback(async () => {
    try {
      await fetch("/api/admin/notifications", { method: "PATCH" });
    } catch {}
    setQueue([]);
    setCurrent(null);
    document.title = originalTitle.current || "PartyFly Admin";
  }, []);

  const handleNextInQueue = useCallback(() => {
    if (!current) return;
    markRead(current._id);
    setQueue((prev) => {
      const nextQueue = prev.filter((n) => n._id !== current._id);
      setCurrent(nextQueue.length > 0 ? nextQueue[0] : null);
      return nextQueue;
    });
  }, [current, markRead]);

  const handleOpenDetails = useCallback(() => {
    if (!current) return;
    markRead(current._id);

    const bookingId = current.data?.bookingId;
    if (bookingId) {
      router.push(`/admin/bookings/${bookingId}`);
    } else if (current.data?.adminUrl) {
      router.push(current.data.adminUrl.replace(/^https?:\/\/[^/]+/, ""));
    } else {
      router.push("/admin/bookings");
    }

    handleDismissCurrent();
  }, [current, markRead, router, handleDismissCurrent]);

  const handleOpenWhatsApp = useCallback(() => {
    if (!current?.whatsappUrl) return;
    window.open(current.whatsappUrl, "_blank");
    markRead(current._id);
    handleDismissCurrent();
  }, [current, markRead, handleDismissCurrent]);

  if (!current) return null;

  const d = current.data;
  const isBooking = current.type === "booking";
  const formattedEventDate = d.bookingDate || d.eventDate
    ? new Date(d.bookingDate || d.eventDate!).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  const totalInQueue = queue.length;

  return (
    <div className="pf-notification-alert-container">
      {/* ── Floating Card / Bottom Sheet ──────────────────── */}
      <div className="pf-alert-card">
        {/* Glow Border Header Indicator */}
        <div
          className="pf-alert-top-bar"
          style={{
            background: isBooking
              ? "linear-gradient(90deg, #d946ef, #ec4899, #f97316)"
              : "linear-gradient(90deg, #3b82f6, #06b6d4, #10b981)",
          }}
        />

        <div className="pf-alert-inner">
          {/* Header row with badge, queue counter and close */}
          <div className="pf-alert-header">
            <div className="pf-alert-badge-group">
              <div
                className="pf-alert-icon-wrap"
                style={{
                  background: isBooking
                    ? "rgba(217,70,239,0.15)"
                    : "rgba(59,130,246,0.15)",
                  color: isBooking ? "#d946ef" : "#3b82f6",
                }}
              >
                <span className="pf-pulse-dot" />
                {isBooking ? <MdCelebration size={16} /> : <MdEmail size={16} />}
              </div>
              <div className="pf-alert-type-title">
                {isBooking ? "New Booking Alert" : "New Contact Inquiry"}
              </div>
              {totalInQueue > 1 && (
                <span className="pf-queue-pill">
                  1 of {totalInQueue}
                </span>
              )}
            </div>

            <div className="pf-header-actions">
              {totalInQueue > 1 && (
                <button
                  onClick={handleDismissAll}
                  className="pf-btn-text"
                  title="Clear all alerts"
                >
                  <MdDoneAll size={14} /> Clear all
                </button>
              )}
              <button
                onClick={handleDismissCurrent}
                className="pf-close-btn"
                title="Dismiss alert"
                aria-label="Close"
              >
                <MdClose size={18} />
              </button>
            </div>
          </div>

          {/* Main Content Body */}
          <div className="pf-alert-content">
            <div className="pf-customer-name">
              {d.customerName || "Customer Request"}
            </div>
            <div className="pf-service-highlight">
              {isBooking ? d.serviceName : d.category || "General Enquiry"}
            </div>

            {/* Quick meta details (Event Date, Time, Phone) */}
            <div className="pf-meta-pills">
              {formattedEventDate && (
                <span className="pf-meta-pill">
                  <MdCalendarToday size={12} /> {formattedEventDate}
                </span>
              )}
              {d.bookingTime && (
                <span className="pf-meta-pill">
                  <MdAccessTime size={12} /> {d.bookingTime}
                </span>
              )}
              {d.customerPhone && (
                <a
                  href={formatPhoneTel(d.customerPhone)}
                  className="pf-meta-pill pf-meta-link"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MdPhone size={12} /> {formatPhoneDisplay(d.customerPhone)}
                </a>
              )}
            </div>

            {/* Customer Message / Notes snippet */}
            {d.message && (
              <div className="pf-message-preview">
                &ldquo;{d.message}&rdquo;
              </div>
            )}
          </div>

          {/* Action Buttons Row */}
          <div className="pf-alert-actions">
            {/* Direct WhatsApp button */}
            <button
              onClick={handleOpenWhatsApp}
              className="pf-action-btn pf-wa-btn"
              title="Reply directly on WhatsApp"
            >
              <IoLogoWhatsapp size={16} /> WhatsApp
            </button>

            {/* View in Admin Details button */}
            <button
              onClick={handleOpenDetails}
              className="pf-action-btn pf-view-btn"
              title="Open full booking details"
            >
              <span>View Details</span>
              <MdOpenInNew size={14} />
            </button>

            {/* Next item in queue if multiple */}
            {totalInQueue > 1 && (
              <button
                onClick={handleNextInQueue}
                className="pf-action-btn pf-next-btn"
                title="View next notification"
              >
                <span>Next</span>
                <MdArrowForward size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Scoped Mobile-First Styles ────────────────────── */}
      <style jsx>{`
        .pf-notification-alert-container {
          position: fixed;
          bottom: 16px;
          right: 16px;
          left: 16px;
          z-index: 99999;
          display: flex;
          justify-content: flex-end;
          pointer-events: none;
          animation: pf-slide-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @media (min-width: 640px) {
          .pf-notification-alert-container {
            left: auto;
            max-width: 440px;
            bottom: 24px;
            right: 24px;
          }
        }

        .pf-alert-card {
          pointer-events: auto;
          width: 100%;
          background: rgba(18, 19, 26, 0.95);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(217, 70, 239, 0.3);
          border-radius: 18px;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6), 0 0 24px rgba(217, 70, 239, 0.15);
          overflow: hidden;
          transition: transform 0.2s ease;
        }

        .pf-alert-top-bar {
          height: 3px;
          width: 100%;
        }

        .pf-alert-inner {
          padding: 14px 16px;
        }

        .pf-alert-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 10px;
          gap: 8px;
        }

        .pf-alert-badge-group {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }

        .pf-alert-icon-wrap {
          position: relative;
          width: 28px;
          height: 28px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .pf-pulse-dot {
          position: absolute;
          top: -2px;
          right: -2px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 8px #22c55e;
          animation: pf-pulse 1.8s infinite;
        }

        .pf-alert-type-title {
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: #d946ef;
          white-space: nowrap;
        }

        .pf-queue-pill {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          color: #e8e9ed;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 12px;
          white-space: nowrap;
        }

        .pf-header-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }

        .pf-btn-text {
          background: none;
          border: none;
          color: #9ca0b0;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 4px 6px;
          border-radius: 6px;
          transition: color 0.15s;
        }

        .pf-btn-text:hover {
          color: #ffffff;
        }

        .pf-close-btn {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: #9ca0b0;
          cursor: pointer;
          width: 28px;
          height: 28px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s;
        }

        .pf-close-btn:hover {
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
        }

        .pf-alert-content {
          margin-bottom: 12px;
        }

        .pf-customer-name {
          font-size: 16px;
          font-weight: 800;
          color: #ffffff;
          line-height: 1.2;
          margin-bottom: 3px;
        }

        .pf-service-highlight {
          font-size: 13px;
          font-weight: 600;
          color: #d946ef;
          margin-bottom: 8px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pf-meta-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 8px;
        }

        .pf-meta-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.08);
          color: #cbd5e1;
        }

        .pf-meta-link {
          color: #38bdf8;
          text-decoration: none;
        }

        .pf-meta-link:hover {
          text-decoration: underline;
        }

        .pf-message-preview {
          font-size: 11px;
          color: #9ca0b0;
          font-style: italic;
          background: rgba(0, 0, 0, 0.25);
          padding: 6px 10px;
          border-radius: 6px;
          border-left: 2px solid #d946ef;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pf-alert-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .pf-action-btn {
          height: 38px;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: all 0.15s ease;
          border: none;
          padding: 0 14px;
        }

        .pf-wa-btn {
          background: #25D366;
          color: #ffffff;
          flex: 1 1 110px;
          box-shadow: 0 2px 10px rgba(37, 211, 102, 0.3);
        }

        .pf-wa-btn:hover {
          background: #20bd5a;
          transform: translateY(-1px);
        }

        .pf-view-btn {
          background: linear-gradient(135deg, #d946ef, #c026d3);
          color: #ffffff;
          flex: 1 1 110px;
          box-shadow: 0 2px 10px rgba(217, 70, 239, 0.3);
        }

        .pf-view-btn:hover {
          filter: brightness(1.1);
          transform: translateY(-1px);
        }

        .pf-next-btn {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          color: #e8e9ed;
          flex: 0 0 auto;
        }

        .pf-next-btn:hover {
          background: rgba(255, 255, 255, 0.14);
        }

        @keyframes pf-slide-up {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes pf-pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.4);
            opacity: 0.6;
          }
        }
      `}</style>
    </div>
  );
}
