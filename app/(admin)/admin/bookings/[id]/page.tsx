"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/components/admin/toast";
import Link from "next/link";
import { getServiceUrlSlug } from "@/lib/format";
import { formatPhoneDisplay, formatWhatsAppNumber, formatPhoneTel } from "@/lib/phone";
import {
  MdArrowBack,
  MdEmail,
  MdPhone,
  MdEventNote,
  MdAccessTime,
  MdPerson,
  MdDelete,
  MdCheckCircle,
  MdCancel,
  MdPending,
  MdContentCopy,
  MdOpenInNew,
  MdLocalOffer,
  MdLocationOn,
  MdCheck,
  MdLock,
  MdRestore,
  MdDeleteForever,
  MdChatBubbleOutline,
} from "react-icons/md";
import { IoLogoWhatsapp } from "react-icons/io5";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return "";
  const now = new Date();
  const past = new Date(dateStr);
  const diffMs = now.getTime() - past.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return past.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function isBookingLocked(booking: any): boolean {
  if (!booking || booking.isDeleted) return false;
  if (booking.status !== "Confirmed") return false;
  try {
    const eventDate = new Date(booking.bookingDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return eventDate >= today;
  } catch {
    return false;
  }
}

const statusConfig: Record<string, { bg: string; color: string; icon: typeof MdPending; label: string }> = {
  Pending: { bg: "var(--admin-warning-soft)", color: "var(--admin-warning)", icon: MdPending, label: "Pending" },
  Confirmed: { bg: "var(--admin-success-soft)", color: "var(--admin-success)", icon: MdCheckCircle, label: "Confirmed" },
  Cancelled: { bg: "var(--admin-danger-soft)", color: "var(--admin-danger)", icon: MdCancel, label: "Cancelled" },
};

export default function BookingDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const { showToast } = useToast();

  async function fetchBooking() {
    try {
      const res = await fetch(`/api/admin/bookings/${id}`);
      const data = await res.json();
      if (res.ok) {
        setBooking(data.booking);
      } else {
        showToast(data.error || "Failed to load booking", "error");
        router.push("/admin/bookings");
      }
    } catch {
      showToast("Error loading booking details", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) fetchBooking();
  }, [id]);

  async function updateStatus(status: string) {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      showToast(`Status updated to ${status}. Customer notification sent!`, "success");
      fetchBooking();
    } catch (err: any) {
      showToast(err.message || "Failed to update status", "error");
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleRestore() {
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to restore");
      showToast("Booking restored successfully!", "success");
      fetchBooking();
    } catch (err: any) {
      showToast(err.message || "Failed to restore booking", "error");
    }
  }

  async function handleDelete() {
    if (isBookingLocked(booking)) {
      showToast(
        "🔒 Confirmed upcoming bookings are locked and cannot be deleted. Please cancel the booking first if you need to remove it.",
        "warning"
      );
      return;
    }

    const isRecycleBin = booking?.isDeleted;
    const confirmMsg = isRecycleBin
      ? "Permanently delete this booking? This CANNOT be undone."
      : "Move this booking to the Recycle Bin? (Auto-purges after 30 days)";

    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(
        `/api/admin/bookings/${id}${isRecycleBin ? "?permanent=true" : ""}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete");
      showToast(data.message || (isRecycleBin ? "Permanently deleted" : "Moved to Recycle Bin"), "success");
      router.push("/admin/bookings");
    } catch (err: any) {
      showToast(err.message || "Failed to delete", "error");
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    showToast("Copied to clipboard", "info");
  }

  if (loading) {
    return (
      <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%" }}>
        <div className="admin-skeleton" style={{ height: 40, width: "60%", maxWidth: 220, borderRadius: 8 }} />
        <div className="admin-skeleton" style={{ height: 80, borderRadius: 14 }} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 16 }}>
          <div className="admin-skeleton" style={{ height: 220, borderRadius: 14 }} />
          <div className="admin-skeleton" style={{ height: 220, borderRadius: 14 }} />
        </div>
        <div className="admin-skeleton" style={{ height: 160, borderRadius: 14 }} />
      </div>
    );
  }

  if (!booking) return null;

  const sc = statusConfig[booking.status] || statusConfig.Pending;
  const StatusIcon = sc.icon;
  const cleanPhone = formatWhatsAppNumber(booking.customerPhone);
  const displayPhone = formatPhoneDisplay(booking.customerPhone);
  const telPhone = formatPhoneTel(booking.customerPhone);
  const locked = isBookingLocked(booking);

  return (
    <div className="admin-animate-in pf-booking-details-container">
      {/* ── Top Bar ──────────────────────────────────────── */}
      <div className="pf-topbar">
        <div className="pf-topbar-left">
          <Link href="/admin/bookings" className="admin-btn admin-btn-ghost admin-btn-sm pf-back-btn" title="Back to bookings">
            <MdArrowBack size={20} />
          </Link>
          <div className="pf-topbar-titles">
            <h2 className="pf-page-title">Booking Details</h2>
            <p className="pf-page-subtitle">
              Received {timeAgo(booking.createdAt)} · <span className="pf-booking-id-tag">{booking._id}</span>
            </p>
          </div>
        </div>
        <div className="pf-topbar-actions">
          {booking.isDeleted ? (
            <>
              <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={handleRestore} style={{ color: "var(--admin-success)" }}>
                <MdRestore size={16} /> Restore
              </button>
              <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={handleDelete}>
                <MdDeleteForever size={16} /> Delete Forever
              </button>
            </>
          ) : locked ? (
            <button
              className="admin-btn admin-btn-secondary admin-btn-sm"
              style={{ opacity: 0.6, cursor: "not-allowed" }}
              onClick={() =>
                showToast(
                  "🔒 Confirmed upcoming bookings cannot be deleted. Change status to Cancelled first if needed.",
                  "warning"
                )
              }
              title="Locked"
            >
              <MdLock size={16} color="var(--admin-warning)" /> Locked (Confirmed)
            </button>
          ) : (
            <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={handleDelete}>
              <MdDelete size={16} /> Move to Trash
            </button>
          )}
        </div>
      </div>

      {/* ── Trash Banner (If Deleted) ────────────────────── */}
      {booking.isDeleted && (
        <div
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 14,
            padding: "16px 20px",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <MdDeleteForever size={24} style={{ color: "var(--admin-danger)" }} />
            <div>
              <div style={{ fontWeight: 800, color: "var(--admin-danger)", fontSize: 14 }}>
                This booking is in the Recycle Bin
              </div>
              <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginTop: 2 }}>
                Deleted by <strong>{booking.deletedBy || "Admin"}</strong> {timeAgo(booking.deletedAt)}. It will auto-purge in 30 days.
              </div>
            </div>
          </div>
          <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={handleRestore} style={{ color: "var(--admin-success)", fontWeight: 700 }}>
            <MdRestore size={16} /> Restore Booking
          </button>
        </div>
      )}

      {/* ── Locked Banner (If Confirmed & Upcoming) ────────── */}
      {locked && (
        <div
          style={{
            background: "rgba(245,158,11,0.08)",
            border: "1px solid rgba(245,158,11,0.3)",
            borderRadius: 14,
            padding: "12px 18px",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <MdLock size={22} style={{ color: "var(--admin-warning)", flexShrink: 0 }} />
          <div style={{ fontSize: 13, color: "var(--admin-text)" }}>
            <strong style={{ color: "var(--admin-warning)" }}>Confirmed Upcoming Booking:</strong> This event is scheduled for{" "}
            {formatDate(booking.bookingDate)} and cannot be deleted. If customer cancels or reschedules, update the status to Cancelled.
          </div>
        </div>
      )}

      {/* ── Status Banner & Quick Action Selector ────────── */}
      <div className="admin-card pf-status-banner">
        <div className="pf-status-info">
          <div className="pf-status-icon-box" style={{ background: sc.bg }}>
            <StatusIcon size={22} color={sc.color} />
          </div>
          <div>
            <div className="pf-status-label" style={{ color: sc.color }}>{sc.label}</div>
            <div className="pf-status-sub">
              Last modified: {timeAgo(booking.updatedAt || booking.createdAt)}
            </div>
          </div>
        </div>
        
        {!booking.isDeleted && (
          <div className="pf-status-controls">
            <span className="pf-status-controls-title">Change status:</span>
            <div className="pf-status-btn-group">
              {["Pending", "Confirmed", "Cancelled"].map((s) => (
                <button
                  key={s}
                  onClick={() => updateStatus(s)}
                  disabled={updatingStatus || booking.status === s}
                  className={`admin-btn admin-btn-sm pf-status-btn ${booking.status === s ? "admin-btn-primary" : "admin-btn-secondary"}`}
                >
                  {booking.status === s && <MdCheck size={14} style={{ marginRight: 2 }} />}
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Responsive Cards Grid ────────────────────────── */}
      <div className="pf-details-grid">
        {/* Customer Information Card */}
        <div className="admin-card pf-card">
          <div className="pf-card-header">
            <MdPerson size={20} color="var(--admin-accent)" />
            <h3 className="pf-card-title">Customer Information</h3>
          </div>

          <div className="pf-info-list">
            <div className="pf-info-item">
              <div className="pf-info-label">Full Name</div>
              <div className="pf-info-value-row">
                <span className="pf-info-value">{booking.customerName}</span>
                <button
                  onClick={() => copyToClipboard(booking.customerName)}
                  className="admin-btn admin-btn-ghost pf-copy-btn"
                  title="Copy name"
                >
                  <MdContentCopy size={14} />
                </button>
              </div>
            </div>

            <div className="pf-info-item">
              <div className="pf-info-label">Phone Number</div>
              <div className="pf-info-value-row">
                <MdPhone size={15} color="var(--admin-text-muted)" className="pf-shrink-0" />
                <a href={telPhone} className="pf-link">
                  {displayPhone}
                </a>
                <button
                  onClick={() => copyToClipboard(displayPhone)}
                  className="admin-btn admin-btn-ghost pf-copy-btn"
                  title="Copy phone"
                >
                  <MdContentCopy size={14} />
                </button>
              </div>
            </div>

            <div className="pf-info-item">
              <div className="pf-info-label">Email Address</div>
              <div className="pf-info-value-row">
                <MdEmail size={15} color="var(--admin-text-muted)" className="pf-shrink-0" />
                <a href={`mailto:${booking.customerEmail}`} className="pf-link pf-break-all">
                  {booking.customerEmail}
                </a>
                <button
                  onClick={() => copyToClipboard(booking.customerEmail)}
                  className="admin-btn admin-btn-ghost pf-copy-btn"
                  title="Copy email"
                >
                  <MdContentCopy size={14} />
                </button>
              </div>
            </div>

            {booking.customerAddress && (
              <div className="pf-info-item">
                <div className="pf-info-label">Event Address</div>
                <div className="pf-info-value-row">
                  <MdLocationOn size={16} color="var(--admin-text-muted)" className="pf-shrink-0" />
                  <span className="pf-info-value pf-break-word">{booking.customerAddress}</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Contact Buttons (Mobile-first responsive row) */}
          <div className="pf-quick-actions">
            <a
              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hi ${booking.customerName}, regarding your PartyFly booking for ${booking.serviceName}...`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn-sm pf-qa-wa"
            >
              <IoLogoWhatsapp size={16} /> WhatsApp
            </a>
            <a href={telPhone} className="admin-btn admin-btn-secondary admin-btn-sm pf-qa-btn">
              <MdPhone size={16} /> Call
            </a>
            <a href={`mailto:${booking.customerEmail}`} className="admin-btn admin-btn-secondary admin-btn-sm pf-qa-btn">
              <MdEmail size={16} /> Email
            </a>
          </div>
        </div>

        {/* Booking Event Details Card */}
        <div className="admin-card pf-card">
          <div className="pf-card-header">
            <MdEventNote size={20} color="var(--admin-accent)" />
            <h3 className="pf-card-title">Booking Details</h3>
          </div>

          <div className="pf-info-list">
            <div className="pf-info-item">
              <div className="pf-info-label">Service Booked</div>
              <div className="pf-info-value-row">
                <a
                  href={`/services/${getServiceUrlSlug(booking.serviceSnapshot) || booking.serviceId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pf-service-link"
                >
                  <span>{booking.serviceName}</span>
                  <MdOpenInNew size={15} />
                </a>
              </div>
            </div>

            <div className="pf-info-item">
              <div className="pf-info-label">Event Date & Time</div>
              <div className="pf-info-value-row">
                <MdAccessTime size={16} color="var(--admin-text-muted)" className="pf-shrink-0" />
                <span className="pf-info-value" style={{ fontWeight: 700 }}>
                  {formatDate(booking.bookingDate)}
                </span>
                <span className="pf-time-badge">{booking.bookingTime}</span>
              </div>
            </div>

            <div className="pf-info-item">
              <div className="pf-info-label">Status</div>
              <div>
                <span
                  className="pf-badge-status"
                  style={{ background: sc.bg, color: sc.color }}
                >
                  <StatusIcon size={14} /> {sc.label}
                </span>
              </div>
            </div>

            {/* Timeline */}
            <div className="pf-timeline-box">
              <div className="pf-info-label" style={{ marginBottom: 8 }}>Booking Timeline</div>
              <div className="pf-timeline-row">
                <div className="pf-timeline-dot" style={{ background: "var(--admin-success)" }} />
                <span className="pf-timeline-title">Submitted</span>
                <span className="pf-timeline-date">{new Date(booking.createdAt).toLocaleString("en-IN")}</span>
              </div>
              {booking.updatedAt && booking.updatedAt !== booking.createdAt && (
                <div className="pf-timeline-row">
                  <div className="pf-timeline-dot" style={{ background: "var(--admin-info)" }} />
                  <span className="pf-timeline-title">Last Updated</span>
                  <span className="pf-timeline-date">{new Date(booking.updatedAt).toLocaleString("en-IN")}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Customer Message */}
        <div className="admin-card pf-card pf-card-full">
          <div className="pf-card-header" style={{ justifyContent: "space-between", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <MdChatBubbleOutline size={20} color="var(--admin-accent)" />
              <h3 className="pf-card-title">Customer Message</h3>
            </div>
            {booking.message && (
              <button
                onClick={() => copyToClipboard(booking.message)}
                className="admin-btn admin-btn-ghost admin-btn-sm"
              >
                <MdContentCopy size={14} /> Copy message
              </button>
            )}
          </div>
          <div className={booking.message ? "pf-message-content" : "pf-message-empty"}>
            {booking.message || "No additional message or special instructions were provided."}
          </div>
        </div>

        {/* Service Details Snapshot Card */}
        {booking.serviceSnapshot && (
          <div className="admin-card pf-card pf-card-full">
            <div className="pf-card-header" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MdLocalOffer size={20} color="var(--admin-accent)" />
                <h3 className="pf-card-title">Service Details (Snapshot at Booking Time)</h3>
              </div>
              <span className="admin-badge admin-badge-info" style={{ fontSize: 10 }}>
                📸 Prices Locked at Booking
              </span>
            </div>

            <div className="pf-snapshot-body">
              {booking.serviceSnapshot.imageUrl && (
                <div className="pf-snapshot-img-box">
                  <img
                    src={booking.serviceSnapshot.imageUrl}
                    alt={booking.serviceSnapshot.title}
                    className="pf-snapshot-img"
                  />
                </div>
              )}

              <div className="pf-snapshot-content">
                <a
                  href={`/services/${getServiceUrlSlug(booking.serviceSnapshot)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pf-snapshot-title"
                >
                  {booking.serviceSnapshot.title}
                  <MdOpenInNew size={15} color="var(--admin-text-muted)" />
                </a>

                {/* Price Display */}
                <div className="pf-price-row">
                  <span className="pf-price-discounted">
                    ₹{booking.serviceSnapshot.priceDiscounted?.toLocaleString("en-IN")}
                  </span>
                  {booking.serviceSnapshot.priceActual > booking.serviceSnapshot.priceDiscounted && (
                    <>
                      <span className="pf-price-actual">
                        ₹{booking.serviceSnapshot.priceActual?.toLocaleString("en-IN")}
                      </span>
                      <span className="admin-badge admin-badge-success" style={{ fontSize: 11 }}>
                        {Math.round(((booking.serviceSnapshot.priceActual - booking.serviceSnapshot.priceDiscounted) / booking.serviceSnapshot.priceActual) * 100)}% OFF
                      </span>
                    </>
                  )}
                </div>

                {/* Categories */}
                {booking.serviceSnapshot.category?.length > 0 && (
                  <div className="pf-badge-list">
                    {booking.serviceSnapshot.category.map((cat: string) => (
                      <span key={cat} className="admin-badge admin-badge-accent">{cat}</span>
                    ))}
                  </div>
                )}

                {/* Meta location/duration */}
                <div className="pf-meta-row">
                  {booking.serviceSnapshot.location && (
                    <span>Location: {booking.serviceSnapshot.location}</span>
                  )}
                  {booking.serviceSnapshot.duration && (
                    <span>Duration: {booking.serviceSnapshot.duration}</span>
                  )}
                </div>

                {/* Features */}
                {booking.serviceSnapshot.features?.length > 0 && (
                  <div className="pf-features-box">
                    <div className="pf-features-title">Included In Package:</div>
                    <div className="pf-features-list">
                      {booking.serviceSnapshot.features.map((f: string, i: number) => (
                        <span key={i} className="pf-feature-chip">
                          ✓ {f}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ── Responsive CSS Styles ────────────────────────── */}
      <style jsx>{`
        .pf-booking-details-container {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
          box-sizing: border-box;
        }

        .pf-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          flex-wrap: wrap;
          gap: 12px;
        }

        .pf-topbar-left {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          flex: 1 1 auto;
        }

        .pf-back-btn {
          padding: 8px;
          border-radius: 10px;
          flex-shrink: 0;
        }

        .pf-topbar-titles {
          min-width: 0;
          overflow: hidden;
        }

        .pf-page-title {
          font-size: 20px;
          font-weight: 800;
          margin: 0;
          line-height: 1.2;
          word-break: break-word;
        }

        .pf-page-subtitle {
          font-size: 12px;
          color: var(--admin-text-muted);
          margin-top: 3px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pf-booking-id-tag {
          font-family: monospace;
          opacity: 0.8;
        }

        .pf-status-banner {
          padding: 16px 20px;
          margin-bottom: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
        }

        .pf-status-info {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .pf-status-icon-box {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .pf-status-label {
          font-size: 15px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .pf-status-sub {
          font-size: 12px;
          color: var(--admin-text-muted);
          margin-top: 2px;
        }

        .pf-status-controls {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .pf-status-controls-title {
          font-size: 12px;
          font-weight: 600;
          color: var(--admin-text-muted);
        }

        .pf-status-btn-group {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .pf-status-btn {
          font-size: 12px;
          padding: 7px 14px;
          border-radius: 8px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
        }

        .pf-details-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
          width: 100%;
        }

        .pf-card {
          padding: 20px;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
          min-width: 0;
          overflow: hidden;
        }

        .pf-card-full {
          grid-column: 1 / -1;
        }

        .pf-card-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 16px;
        }

        .pf-card-title {
          font-size: 13px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: var(--admin-text-secondary);
          margin: 0;
        }

        .pf-info-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
          flex: 1;
        }

        .pf-info-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .pf-info-label {
          font-size: 11px;
          font-weight: 600;
          color: var(--admin-text-muted);
          text-transform: uppercase;
          letter-spacing: 0.4px;
        }

        .pf-info-value-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          min-width: 0;
        }

        .pf-info-value {
          font-size: 14px;
          font-weight: 600;
          color: var(--admin-text);
        }

        .pf-link {
          color: var(--admin-accent);
          text-decoration: none;
          font-weight: 600;
          font-size: 14px;
          transition: opacity 0.2s;
        }

        .pf-link:hover {
          text-decoration: underline;
        }

        .pf-service-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 15px;
          font-weight: 700;
          color: var(--admin-accent);
          text-decoration: none;
          word-break: break-word;
          overflow-wrap: anywhere;
        }

        .pf-service-link:hover {
          text-decoration: underline;
        }

        .pf-copy-btn {
          padding: 4px 6px;
          min-height: auto;
          border-radius: 6px;
          flex-shrink: 0;
        }

        .pf-time-badge {
          font-size: 12px;
          padding: 2px 8px;
          background: rgba(255,255,255,0.06);
          border: 1px solid var(--admin-border);
          border-radius: 6px;
          color: var(--admin-text-secondary);
        }

        .pf-badge-status {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .pf-timeline-box {
          margin-top: 10px;
          padding-top: 14px;
          border-top: 1px solid var(--admin-border);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .pf-timeline-row {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
        }

        .pf-timeline-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .pf-timeline-title {
          color: var(--admin-text-secondary);
          font-weight: 500;
        }

        .pf-timeline-date {
          margin-left: auto;
          color: var(--admin-text-muted);
          font-size: 11px;
        }

        .pf-quick-actions {
          display: flex;
          gap: 8px;
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid var(--admin-border);
          flex-wrap: wrap;
        }

        .pf-qa-wa {
          background: #25D366;
          color: #ffffff;
          flex: 1 1 110px;
          font-size: 12px;
          font-weight: 700;
          border: none;
        }

        .pf-qa-wa:hover {
          filter: brightness(1.1);
        }

        .pf-qa-btn {
          flex: 1 1 70px;
          font-size: 12px;
          font-weight: 600;
        }

        .pf-snapshot-body {
          display: flex;
          gap: 20px;
          flex-wrap: wrap;
          align-items: flex-start;
        }

        .pf-snapshot-img-box {
          width: 140px;
          height: 110px;
          border-radius: 12px;
          overflow: hidden;
          flex-shrink: 0;
          border: 1px solid var(--admin-border);
          background: var(--admin-surface);
        }

        .pf-snapshot-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .pf-snapshot-content {
          flex: 1 1 240px;
          min-width: 0;
        }

        .pf-snapshot-title {
          font-size: 17px;
          font-weight: 800;
          color: var(--admin-text);
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          word-break: break-word;
          margin-bottom: 8px;
        }

        .pf-price-row {
          display: flex;
          align-items: baseline;
          gap: 8px;
          margin-bottom: 10px;
          flex-wrap: wrap;
        }

        .pf-price-discounted {
          font-size: 22px;
          font-weight: 800;
          color: var(--admin-success);
        }

        .pf-price-actual {
          font-size: 14px;
          text-decoration: line-through;
          color: var(--admin-text-muted);
        }

        .pf-badge-list {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          margin-bottom: 8px;
        }

        .pf-meta-row {
          display: flex;
          gap: 14px;
          font-size: 12px;
          color: var(--admin-text-secondary);
          flex-wrap: wrap;
          margin-bottom: 12px;
        }

        .pf-features-box {
          padding-top: 12px;
          border-top: 1px solid var(--admin-border);
        }

        .pf-features-title {
          font-size: 11px;
          font-weight: 700;
          color: var(--admin-text-muted);
          text-transform: uppercase;
          margin-bottom: 6px;
        }

        .pf-features-list {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .pf-feature-chip {
          display: inline-block;
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 11px;
          background: var(--admin-surface);
          border: 1px solid var(--admin-border);
          color: var(--admin-text-secondary);
        }

        .pf-message-content {
          padding: 14px;
          border-radius: 10px;
          background: var(--admin-surface);
          border: 1px solid var(--admin-border);
          font-size: 13px;
          line-height: 1.6;
          white-space: pre-wrap;
          word-break: break-word;
          color: var(--admin-text);
        }

        .pf-message-empty {
          font-size: 13px;
          font-style: italic;
          color: var(--admin-text-muted);
          margin: 0;
        }

        .pf-shrink-0 {
          flex-shrink: 0;
        }

        .pf-break-all {
          word-break: break-all;
        }

        .pf-break-word {
          word-break: break-word;
        }

        /* ── Mobile Responsive Breakpoint (Android / Phones / Tablets) ── */
        @media (max-width: 768px) {
          .pf-details-grid {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .pf-card {
            padding: 16px;
          }

          .pf-page-title {
            font-size: 18px;
          }

          .pf-status-banner {
            padding: 14px;
            flex-direction: column;
            align-items: stretch;
            gap: 14px;
          }

          .pf-status-controls {
            flex-direction: column;
            align-items: stretch;
          }

          .pf-status-btn-group {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            width: 100%;
          }

          .pf-status-btn {
            padding: 8px 4px;
            font-size: 11px;
            text-align: center;
          }

          .pf-snapshot-body {
            flex-direction: column;
          }

          .pf-snapshot-img-box {
            width: 100%;
            height: 160px;
          }

          .pf-quick-actions {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
          }

          .pf-qa-wa, .pf-qa-btn {
            flex: none;
            padding: 8px 4px;
            font-size: 11px;
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
}
