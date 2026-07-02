"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/components/admin/toast";
import Link from "next/link";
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
} from "react-icons/md";
import { IoLogoWhatsapp } from "react-icons/io5";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function timeAgo(dateStr: string): string {
  const now = new Date();
  const past = new Date(dateStr);
  const diffMs = now.getTime() - past.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return past.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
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
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed");
      showToast(`Status updated to ${status}`, "success");
      fetchBooking();
    } catch {
      showToast("Failed to update status", "error");
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this booking? This cannot be undone.")) return;
    try {
      await fetch(`/api/admin/bookings/${id}`, { method: "DELETE" });
      showToast("Booking deleted", "success");
      router.push("/admin/bookings");
    } catch {
      showToast("Failed to delete", "error");
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    showToast("Copied to clipboard", "info");
  }

  if (loading) {
    return (
      <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="admin-skeleton" style={{ height: 40, width: 200, borderRadius: 8 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div className="admin-skeleton" style={{ height: 240, borderRadius: 16 }} />
          <div className="admin-skeleton" style={{ height: 240, borderRadius: 16 }} />
        </div>
        <div className="admin-skeleton" style={{ height: 120, borderRadius: 16 }} />
      </div>
    );
  }

  if (!booking) return null;

  const sc = statusConfig[booking.status] || statusConfig.Pending;
  const StatusIcon = sc.icon;

  return (
    <div className="admin-animate-in">
      {/* ── Top Bar ──────────────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/admin/bookings" className="admin-btn admin-btn-ghost admin-btn-sm" style={{ padding: 8 }}>
            <MdArrowBack size={20} />
          </Link>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>Booking Details</h2>
            <p style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
              Received {timeAgo(booking.createdAt)}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={handleDelete}>
            <MdDelete size={15} /> Delete
          </button>
        </div>
      </div>

      {/* ── Status Banner ────────────────────────────────── */}
      <div className="admin-card" style={{ padding: "16px 20px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: sc.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <StatusIcon size={20} color={sc.color} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: sc.color }}>{sc.label}</div>
            <div style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
              Booking ID: <span style={{ fontFamily: "monospace", fontSize: 11 }}>{booking._id}</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {["Pending", "Confirmed", "Cancelled"].map((s) => (
            <button
              key={s}
              onClick={() => updateStatus(s)}
              disabled={updatingStatus || booking.status === s}
              className={`admin-btn admin-btn-sm ${booking.status === s ? "admin-btn-primary" : "admin-btn-secondary"}`}
              style={{ fontSize: 12, padding: "6px 14px" }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* ── Main Content Grid ────────────────────────────── */}
      <div style={{ display: "grid", gap: 20, gridTemplateColumns: "1fr 1fr" }}>
        {/* Customer Info */}
        <div className="admin-card" style={{ padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
            <MdPerson size={18} color="var(--admin-accent)" />
            <h3 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--admin-text-secondary)" }}>
              Customer Information
            </h3>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <InfoRow label="Full Name" value={booking.customerName} onCopy={() => copyToClipboard(booking.customerName)} />

            <div>
              <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 4 }}>Email Address</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MdEmail size={16} color="var(--admin-text-muted)" />
                <a href={`mailto:${booking.customerEmail}`} style={{ color: "var(--admin-accent)", textDecoration: "none", fontWeight: 500, fontSize: 14 }}>
                  {booking.customerEmail}
                </a>
                <button onClick={() => copyToClipboard(booking.customerEmail)} className="admin-btn admin-btn-ghost" style={{ padding: 4, minHeight: "auto" }}>
                  <MdContentCopy size={14} />
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 4 }}>Phone Number</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MdPhone size={16} color="var(--admin-text-muted)" />
                <a href={`tel:${booking.customerPhone}`} style={{ color: "var(--admin-accent)", textDecoration: "none", fontWeight: 500, fontSize: 14 }}>
                  {booking.customerPhone}
                </a>
                <button onClick={() => copyToClipboard(booking.customerPhone)} className="admin-btn admin-btn-ghost" style={{ padding: 4, minHeight: "auto" }}>
                  <MdContentCopy size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div style={{ display: "flex", gap: 8, marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--admin-border)" }}>
            <a
              href={`https://wa.me/${booking.customerPhone.replace(/[\s-+]/g, "")}?text=${encodeURIComponent(`Hi ${booking.customerName}, regarding your booking for ${booking.serviceName}...`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn-sm"
              style={{ background: "#25D366", color: "#fff", flex: 1, fontSize: 12 }}
            >
              <IoLogoWhatsapp size={15} /> WhatsApp
            </a>
            <a href={`tel:${booking.customerPhone}`} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ flex: 1, fontSize: 12 }}>
              <MdPhone size={15} /> Call
            </a>
            <a href={`mailto:${booking.customerEmail}`} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ flex: 1, fontSize: 12 }}>
              <MdEmail size={15} /> Email
            </a>
          </div>
        </div>

        {/* Booking Info */}
        <div className="admin-card" style={{ padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
            <MdEventNote size={18} color="var(--admin-accent)" />
            <h3 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--admin-text-secondary)" }}>
              Booking Information
            </h3>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 4 }}>Service</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <a
                  href={`/services/${booking.serviceSnapshot?.shortId ? `${booking.serviceSnapshot.slug}-${booking.serviceSnapshot.shortId}` : booking.serviceSnapshot?.slug || booking.serviceId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontWeight: 600, fontSize: 15, color: "var(--admin-accent)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}
                >
                  {booking.serviceName}
                  <MdOpenInNew size={14} />
                </a>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 4 }}>Date & Time</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MdAccessTime size={16} color="var(--admin-text-muted)" />
                <span style={{ fontWeight: 600, fontSize: 14 }}>
                  {formatDate(booking.bookingDate)}
                </span>
                <span style={{ fontSize: 13, color: "var(--admin-text-secondary)" }}>at {booking.bookingTime}</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 4 }}>Current Status</div>
              <span style={{
                display: "inline-flex", alignItems: "center", gap: 5,
                padding: "5px 12px", borderRadius: 20, fontSize: 12,
                fontWeight: 700, background: sc.bg, color: sc.color,
                textTransform: "uppercase", letterSpacing: 0.5,
              }}>
                <StatusIcon size={14} /> {sc.label}
              </span>
            </div>
          </div>

          {/* Timeline */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--admin-border)" }}>
            <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 8 }}>Timeline</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--admin-success)", flexShrink: 0 }} />
                <span style={{ color: "var(--admin-text-secondary)" }}>Created</span>
                <span style={{ color: "var(--admin-text-muted)", marginLeft: "auto", fontSize: 12 }}>
                  {new Date(booking.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
              {booking.updatedAt !== booking.createdAt && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--admin-info)", flexShrink: 0 }} />
                  <span style={{ color: "var(--admin-text-secondary)" }}>Last Updated</span>
                  <span style={{ color: "var(--admin-text-muted)", marginLeft: "auto", fontSize: 12 }}>
                    {new Date(booking.updatedAt).toLocaleString("en-IN")}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Service Snapshot (Full Width) ─────────────────── */}
        {booking.serviceSnapshot && (
          <div className="admin-card" style={{ padding: 24, gridColumn: "1 / -1" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MdLocalOffer size={18} color="var(--admin-accent)" />
                <h3 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--admin-text-secondary)" }}>
                  Service Details (at booking time)
                </h3>
              </div>
              <span className="admin-badge admin-badge-info" style={{ fontSize: 10 }}>
                📸 Snapshot — prices locked at booking time
              </span>
            </div>

            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              {/* Service Image */}
              {booking.serviceSnapshot.imageUrl && (
                <div style={{ width: 160, height: 120, borderRadius: 12, overflow: "hidden", flexShrink: 0, border: "1px solid var(--admin-border)" }}>
                  <img
                    src={booking.serviceSnapshot.imageUrl}
                    alt={booking.serviceSnapshot.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>
              )}

              {/* Service Details */}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 8 }}>
                  <a
                    href={`/services/${booking.serviceSnapshot.shortId ? `${booking.serviceSnapshot.slug}-${booking.serviceSnapshot.shortId}` : booking.serviceSnapshot.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: 18, fontWeight: 700, color: "var(--admin-text)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    {booking.serviceSnapshot.title}
                    <MdOpenInNew size={14} color="var(--admin-text-muted)" />
                  </a>
                </div>

                {/* Price */}
                <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 12 }}>
                  <span style={{ fontSize: 22, fontWeight: 800, color: "var(--admin-success)" }}>
                    ₹{booking.serviceSnapshot.priceDiscounted.toLocaleString("en-IN")}
                  </span>
                  {booking.serviceSnapshot.priceActual > booking.serviceSnapshot.priceDiscounted && (
                    <>
                      <span style={{ fontSize: 14, textDecoration: "line-through", color: "var(--admin-text-muted)" }}>
                        ₹{booking.serviceSnapshot.priceActual.toLocaleString("en-IN")}
                      </span>
                      <span className="admin-badge admin-badge-success" style={{ fontSize: 10 }}>
                        {Math.round(((booking.serviceSnapshot.priceActual - booking.serviceSnapshot.priceDiscounted) / booking.serviceSnapshot.priceActual) * 100)}% OFF
                      </span>
                    </>
                  )}
                </div>

                {/* Category Badges */}
                {booking.serviceSnapshot.category?.length > 0 && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                    {booking.serviceSnapshot.category.map((cat: string) => (
                      <span key={cat} className="admin-badge admin-badge-accent">{cat}</span>
                    ))}
                  </div>
                )}

                {/* Meta Row */}
                <div style={{ display: "flex", gap: 16, fontSize: 13, color: "var(--admin-text-secondary)", flexWrap: "wrap" }}>
                  {booking.serviceSnapshot.location && (
                    <span>📍 {booking.serviceSnapshot.location}</span>
                  )}
                  {booking.serviceSnapshot.duration && (
                    <span>⏱️ {booking.serviceSnapshot.duration}</span>
                  )}
                </div>

                {/* Features */}
                {booking.serviceSnapshot.features?.length > 0 && (
                  <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--admin-border)" }}>
                    <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 8 }}>Included Features</div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {booking.serviceSnapshot.features.map((f: string, i: number) => (
                        <span key={i} style={{
                          display: "inline-block", padding: "4px 10px", borderRadius: 8,
                          fontSize: 12, background: "var(--admin-surface)", border: "1px solid var(--admin-border)",
                          color: "var(--admin-text-secondary)",
                        }}>
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Message (Full Width) */}
        <div className="admin-card" style={{ padding: 24, gridColumn: "1 / -1" }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--admin-text-secondary)", marginBottom: 14 }}>
            💬 Customer Message
          </h3>
          {booking.message ? (
            <div style={{
              padding: 16, borderRadius: 12,
              background: "var(--admin-surface)",
              border: "1px solid var(--admin-border)",
              fontSize: 14, lineHeight: 1.7, whiteSpace: "pre-wrap",
              color: "var(--admin-text)",
            }}>
              {booking.message}
            </div>
          ) : (
            <p style={{ fontSize: 14, fontStyle: "italic", color: "var(--admin-text-muted)" }}>
              No message was provided by the customer.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────

function InfoRow({ label, value, onCopy }: { label: string; value: string; onCopy?: () => void }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 4 }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 15 }}>
        {value}
        {onCopy && (
          <button onClick={onCopy} className="admin-btn admin-btn-ghost" style={{ padding: 4, minHeight: "auto" }}>
            <MdContentCopy size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
