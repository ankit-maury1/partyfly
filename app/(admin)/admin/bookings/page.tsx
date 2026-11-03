"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useToast } from "@/components/admin/toast";
import Link from "next/link";
import { getServiceUrlSlug } from "@/lib/format";
import { formatPhoneDisplay, formatWhatsAppNumber, formatPhoneTel } from "@/lib/phone";
import {
  MdDelete,
  MdVisibility,
  MdSearch,
  MdFilterList,
  MdEventNote,
  MdPending,
  MdCheckCircle,
  MdCancel,
  MdRefresh,
  MdPhone,
  MdEmail,
  MdLock,
  MdRestore,
  MdDeleteForever,
  MdAutoDelete,
  MdWarning,
  MdChatBubbleOutline,
} from "react-icons/md";
import { IoLogoWhatsapp } from "react-icons/io5";

// ── Helpers ────────────────────────────────────────────────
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
  return past.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function getDaysRemainingInTrash(deletedAtStr?: string): number {
  if (!deletedAtStr) return 30;
  const deletedAt = new Date(deletedAtStr).getTime();
  const expiryAt = deletedAt + 30 * 24 * 60 * 60 * 1000;
  const msLeft = expiryAt - Date.now();
  const daysLeft = Math.ceil(msLeft / (24 * 60 * 60 * 1000));
  return Math.max(0, daysLeft);
}

function isBookingLocked(booking: any): boolean {
  if (booking.isDeleted) return false;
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

function statusBadge(status: string) {
  const map: Record<string, { bg: string; color: string; icon: typeof MdPending }> = {
    Pending: { bg: "var(--admin-warning-soft)", color: "var(--admin-warning)", icon: MdPending },
    Confirmed: { bg: "var(--admin-success-soft)", color: "var(--admin-success)", icon: MdCheckCircle },
    Cancelled: { bg: "var(--admin-danger-soft)", color: "var(--admin-danger)", icon: MdCancel },
  };
  const s = map[status] || map.Pending;
  const Icon = s.icon;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "4px 10px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 700,
        background: s.bg,
        color: s.color,
        textTransform: "uppercase",
        letterSpacing: 0.5,
      }}
    >
      <Icon size={13} /> {status}
    </span>
  );
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [activeTab, setActiveTab] = useState<"active" | "deleted">("active");
  const [stats, setStats] = useState({ total: 0, pending: 0, confirmed: 0, cancelled: 0, deleted: 0 });
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/bookings?tab=${activeTab}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setBookings(data.bookings || []);
      if (data.stats) {
        setStats(data.stats);
      }
    } catch {
      showToast("Failed to load bookings", "error");
    } finally {
      setLoading(false);
    }
  }, [activeTab, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  // ── Filtered & Searched bookings ─────────────────────────
  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      const matchesStatus =
        activeTab === "deleted" || statusFilter === "All" || b.status === statusFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        b.customerName?.toLowerCase().includes(q) ||
        b.customerEmail?.toLowerCase().includes(q) ||
        b.customerPhone?.includes(q) ||
        b.serviceName?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [bookings, search, statusFilter, activeTab]);

  // ── Actions ──────────────────────────────────────────────
  async function handleDelete(booking: any) {
    if (isBookingLocked(booking)) {
      showToast(
        "🔒 Confirmed upcoming bookings are locked and cannot be deleted. Change status to Cancelled first if needed.",
        "error"
      );
      return;
    }

    const isRecycleBin = booking.isDeleted;
    const confirmMsg = isRecycleBin
      ? `Permanently delete booking for ${booking.customerName}? This CANNOT be undone.`
      : `Move booking for ${booking.customerName} to Recycle Bin? (Auto-purges after 30 days)`;

    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(
        `/api/admin/bookings/${booking._id}${isRecycleBin ? "?permanent=true" : ""}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete");
      }
      showToast(data.message || (isRecycleBin ? "Permanently deleted" : "Moved to Recycle Bin"), "success");
      load();
    } catch (err: any) {
      showToast(err.message || "Failed to delete booking", "error");
    }
  }

  async function handleRestore(id: string) {
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to restore");
      showToast("Booking restored successfully!", "success");
      load();
    } catch (err: any) {
      showToast(err.message || "Failed to restore booking", "error");
    }
  }

  async function handleEmptyRecycleBin() {
    if (!confirm("Are you sure you want to permanently delete ALL bookings in the Recycle Bin? This cannot be undone.")) {
      return;
    }
    try {
      const res = await fetch("/api/admin/bookings?action=empty-recycle-bin", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to empty recycle bin");
      showToast(`Recycle bin emptied (${data.deletedCount || 0} items removed)`, "success");
      load();
    } catch (err: any) {
      showToast(err.message || "Failed to empty recycle bin", "error");
    }
  }

  async function updateStatus(id: string, status: string) {
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update");
      showToast(`Status updated to ${status}. Customer email notification dispatched!`, "success");
      load();
    } catch {
      showToast("Failed to update status", "error");
    }
  }

  return (
    <div className="admin-animate-in">
      {/* ── Header ────────────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Bookings Management</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)", marginTop: 3 }}>
            Manage bookings, trigger email updates, and access the 30-day recycle bin
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {activeTab === "deleted" && stats.deleted > 0 && (
            <button
              className="admin-btn admin-btn-danger admin-btn-sm"
              onClick={handleEmptyRecycleBin}
              title="Permanently empty recycle bin"
            >
              <MdDeleteForever size={16} /> Empty Trash
            </button>
          )}
          <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={load} disabled={loading}>
            <MdRefresh size={16} className={loading ? "admin-spin-icon" : ""} /> Refresh
          </button>
        </div>
      </div>

      {/* ── Tabs Navigation ──────────────────────────────── */}
      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 20,
          borderBottom: "1px solid var(--admin-border)",
          paddingBottom: 12,
          overflowX: "auto",
        }}
      >
        <button
          onClick={() => {
            setActiveTab("active");
            setStatusFilter("All");
          }}
          className={`admin-btn admin-btn-sm ${activeTab === "active" ? "admin-btn-primary" : "admin-btn-secondary"}`}
          style={{ padding: "8px 16px", borderRadius: 10, fontWeight: 700 }}
        >
          Active Bookings ({stats.total})
        </button>
        <button
          onClick={() => {
            setActiveTab("deleted");
            setStatusFilter("All");
          }}
          className={`admin-btn admin-btn-sm ${activeTab === "deleted" ? "admin-btn-danger" : "admin-btn-secondary"}`}
          style={{ padding: "8px 16px", borderRadius: 10, fontWeight: 700 }}
        >
          🗑️ Recycle Bin ({stats.deleted})
        </button>
      </div>

      {/* ── Active Stats Cards ────────────────────────────── */}
      {activeTab === "active" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 12,
            marginBottom: 20,
          }}
          className="admin-stagger"
        >
          {[
            {
              label: "All Active",
              value: stats.total,
              icon: MdEventNote,
              color: "var(--admin-accent)",
              bg: "var(--admin-accent-soft)",
              filter: "All",
            },
            {
              label: "Pending",
              value: stats.pending,
              icon: MdPending,
              color: "var(--admin-warning)",
              bg: "var(--admin-warning-soft)",
              filter: "Pending",
            },
            {
              label: "Confirmed",
              value: stats.confirmed,
              icon: MdCheckCircle,
              color: "var(--admin-success)",
              bg: "var(--admin-success-soft)",
              filter: "Confirmed",
            },
            {
              label: "Cancelled",
              value: stats.cancelled,
              icon: MdCancel,
              color: "var(--admin-danger)",
              bg: "var(--admin-danger-soft)",
              filter: "Cancelled",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              onClick={() => setStatusFilter(stat.filter)}
              className="admin-card"
              style={{
                padding: "14px 16px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                cursor: "pointer",
                border: statusFilter === stat.filter ? `1.5px solid ${stat.color}` : "1px solid var(--admin-border)",
                transition: "all 0.2s ease",
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: stat.bg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <stat.icon size={20} color={stat.color} />
              </div>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: stat.color, lineHeight: 1 }}>
                  {loading ? "—" : stat.value}
                </div>
                <div style={{ fontSize: 11, color: "var(--admin-text-muted)", fontWeight: 600, marginTop: 2 }}>
                  {stat.label}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Recycle Bin Notice Banner ─────────────────────── */}
      {activeTab === "deleted" && (
        <div
          style={{
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.25)",
            borderRadius: 12,
            padding: "14px 18px",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <MdAutoDelete size={24} style={{ color: "var(--admin-danger)", flexShrink: 0 }} />
          <div style={{ fontSize: 13, color: "var(--admin-text)" }}>
            <span style={{ fontWeight: 700, color: "var(--admin-danger)" }}>30-Day Recycle Bin Active:</span> Deleted
            bookings stay here for 30 days before being automatically purged forever. You can restore accidental
            deletions at any time.
          </div>
        </div>
      )}

      {/* ── Search & Filter Bar ──────────────────────────── */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: "1 1 260px" }}>
          <MdSearch
            size={18}
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--admin-text-muted)",
            }}
          />
          <input
            className="admin-input"
            placeholder="Search by customer name, phone, email, or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 38 }}
          />
        </div>

        {activeTab === "active" && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
            <MdFilterList size={18} color="var(--admin-text-muted)" />
            {["All", "Pending", "Confirmed", "Cancelled"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`admin-btn admin-btn-sm ${statusFilter === s ? "admin-btn-primary" : "admin-btn-secondary"}`}
                style={{ padding: "6px 14px", fontSize: 12, borderRadius: 8 }}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Content ──────────────────────────────────────── */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="admin-skeleton" style={{ height: 72, borderRadius: 12 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-empty">
          <div className="admin-empty-icon">{activeTab === "deleted" ? "🗑️" : "📅"}</div>
          <p style={{ fontWeight: 700, fontSize: 16, color: "var(--admin-text)" }}>
            {activeTab === "deleted"
              ? "Recycle Bin is Empty"
              : search || statusFilter !== "All"
              ? "No bookings match your filters"
              : "No bookings found"}
          </p>
          <p style={{ fontSize: 13, marginTop: 4 }}>
            {activeTab === "deleted"
              ? "Any deleted bookings will appear here for 30 days before auto-purging"
              : search || statusFilter !== "All"
              ? "Try adjusting your search query or filter"
              : "New customer booking requests will appear here"}
          </p>
        </div>
      ) : (
        <>
          {/* ── Desktop Table ────────────────────────────── */}
          <div
            className="admin-table-wrapper"
            style={{
              background: "var(--admin-surface)",
              borderRadius: 16,
              border: "1px solid var(--admin-border)",
              overflow: "hidden",
            }}
          >
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Booking Date</th>
                  <th>Status</th>
                  {activeTab === "deleted" ? <th>Deleted By & Time</th> : <th>Received</th>}
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((booking) => {
                  const locked = isBookingLocked(booking);
                  const cleanPhone = formatWhatsAppNumber(booking.customerPhone);
                  const displayPhone = formatPhoneDisplay(booking.customerPhone);
                  const telPhone = formatPhoneTel(booking.customerPhone);
                  const daysLeft = activeTab === "deleted" ? getDaysRemainingInTrash(booking.deletedAt) : 0;

                  return (
                    <tr key={booking._id} style={{ opacity: booking.isDeleted ? 0.85 : 1 }}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{booking.customerName}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 3 }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 3,
                              fontSize: 12,
                              color: "var(--admin-text-muted)",
                            }}
                          >
                            <MdEmail size={12} /> {booking.customerEmail}
                          </span>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 3,
                              fontSize: 12,
                              color: "var(--admin-text-muted)",
                            }}
                          >
                            <MdPhone size={12} /> {displayPhone}
                          </span>
                          {booking.message && (
                            <span
                              title={booking.message}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 3,
                                maxWidth: 180,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                fontSize: 12,
                                color: "var(--admin-accent)",
                              }}
                            >
                              <MdChatBubbleOutline size={12} /> {booking.message}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <a
                          href={`/services/${getServiceUrlSlug(booking.serviceSnapshot) || booking.serviceId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontWeight: 600,
                            fontSize: 13,
                            color: "var(--admin-accent)",
                            textDecoration: "none",
                          }}
                        >
                          {booking.serviceName}
                        </a>
                        {booking.serviceSnapshot?.priceDiscounted != null && (
                          <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginTop: 2 }}>
                            ₹{booking.serviceSnapshot.priceDiscounted.toLocaleString("en-IN")}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>
                          {new Date(booking.bookingDate).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>{booking.bookingTime}</div>
                      </td>
                      <td>
                        {activeTab === "deleted" ? (
                          <span
                            style={{
                              background: "rgba(239,68,68,0.12)",
                              color: "var(--admin-danger)",
                              padding: "4px 8px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            🗑️ Deleted ({booking.status})
                          </span>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <select
                              value={booking.status}
                              onChange={(e) => updateStatus(booking._id, e.target.value)}
                              className="admin-select"
                              style={{
                                padding: "4px 24px 4px 8px",
                                fontSize: 12,
                                borderRadius: 8,
                                height: "auto",
                                minWidth: 110,
                              }}
                            >
                              <option value="Pending">⏳ Pending</option>
                              <option value="Confirmed">✅ Confirmed</option>
                              <option value="Cancelled">❌ Cancelled</option>
                            </select>
                            {locked && (
                              <span
                                style={{
                                  fontSize: 10,
                                  color: "var(--admin-warning)",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 3,
                                  fontWeight: 600,
                                }}
                              >
                                <MdLock size={12} /> Locked (Upcoming)
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        {activeTab === "deleted" ? (
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--admin-text)" }}>
                              {booking.deletedBy || "Admin"}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
                              {timeAgo(booking.deletedAt)} ·{" "}
                              <span style={{ color: "var(--admin-warning)", fontWeight: 600 }}>
                                {daysLeft}d left
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                            {timeAgo(booking.createdAt)}
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          {activeTab === "deleted" ? (
                            <>
                              <button
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                onClick={() => handleRestore(booking._id)}
                                title="Restore to active bookings"
                                style={{ color: "var(--admin-success)" }}
                              >
                                <MdRestore size={16} /> Restore
                              </button>
                              <button
                                className="admin-btn admin-btn-ghost admin-btn-sm"
                                style={{ color: "var(--admin-danger)" }}
                                onClick={() => handleDelete(booking)}
                                title="Delete Permanently"
                              >
                                <MdDeleteForever size={16} />
                              </button>
                            </>
                          ) : (
                            <>
                              <Link
                                href={`/admin/bookings/${booking._id}`}
                                className="admin-btn admin-btn-ghost admin-btn-sm"
                                title="View Details"
                              >
                                <MdVisibility size={16} />
                              </Link>
                              {locked ? (
                                <button
                                  className="admin-btn admin-btn-ghost admin-btn-sm"
                                  style={{ color: "var(--admin-text-muted)", cursor: "not-allowed", opacity: 0.5 }}
                                  onClick={() =>
                                    showToast(
                                      "🔒 This booking is Confirmed and the event date has not passed yet. It cannot be deleted. Change status to Cancelled first if you need to delete.",
                                      "warning"
                                    )
                                  }
                                  title="Locked: Confirmed upcoming booking cannot be deleted"
                                >
                                  <MdLock size={16} color="var(--admin-warning)" />
                                </button>
                              ) : (
                                <button
                                  className="admin-btn admin-btn-ghost admin-btn-sm"
                                  style={{ color: "var(--admin-danger)" }}
                                  onClick={() => handleDelete(booking)}
                                  title="Move to Recycle Bin"
                                >
                                  <MdDelete size={16} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ── Mobile Cards ─────────────────────────────── */}
          <div className="admin-cards-view" style={{ display: "none", flexDirection: "column", gap: 12 }}>
            {filtered.map((booking) => {
              const locked = isBookingLocked(booking);
              const cleanPhone = formatWhatsAppNumber(booking.customerPhone);
              const displayPhone = formatPhoneDisplay(booking.customerPhone);
              const telPhone = formatPhoneTel(booking.customerPhone);
              const daysLeft = activeTab === "deleted" ? getDaysRemainingInTrash(booking.deletedAt) : 0;

              return (
                <div
                  key={booking._id}
                  className="admin-card"
                  style={{
                    padding: 16,
                    border: locked
                      ? "1px solid rgba(245, 158, 11, 0.4)"
                      : booking.isDeleted
                      ? "1px solid rgba(239, 68, 68, 0.3)"
                      : "1px solid var(--admin-border)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16 }}>{booking.customerName}</div>
                      <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginTop: 2 }}>
                        {displayPhone} · {booking.customerEmail}
                      </div>
                    </div>
                    <div>
                      {booking.isDeleted ? (
                        <span
                          style={{
                            background: "rgba(239,68,68,0.12)",
                            color: "var(--admin-danger)",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          🗑️ In Trash
                        </span>
                      ) : (
                        statusBadge(booking.status)
                      )}
                    </div>
                  </div>

                  {locked && (
                    <div
                      style={{
                        background: "rgba(245, 158, 11, 0.1)",
                        border: "1px solid rgba(245, 158, 11, 0.3)",
                        borderRadius: 8,
                        padding: "6px 10px",
                        marginBottom: 12,
                        fontSize: 11,
                        color: "var(--admin-warning)",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontWeight: 600,
                      }}
                    >
                      <MdLock size={14} /> Confirmed & Upcoming (Locked from deletion)
                    </div>
                  )}

                  {activeTab === "deleted" && (
                    <div
                      style={{
                        background: "rgba(239,68,68,0.06)",
                        border: "1px solid rgba(239,68,68,0.18)",
                        borderRadius: 8,
                        padding: "8px 10px",
                        marginBottom: 12,
                        fontSize: 12,
                      }}
                    >
                      <span style={{ color: "var(--admin-text-muted)" }}>Deleted by: </span>
                      <strong>{booking.deletedBy || "Admin"}</strong> ({timeAgo(booking.deletedAt)})
                      <div style={{ color: "var(--admin-warning)", fontWeight: 700, fontSize: 11, marginTop: 2 }}>
                        ⏳ Auto-purges in {daysLeft} days
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 8,
                      fontSize: 13,
                      marginBottom: 12,
                      background: "var(--admin-surface)",
                      padding: 10,
                      borderRadius: 10,
                    }}
                  >
                    <div>
                      <span style={{ color: "var(--admin-text-muted)", fontSize: 11 }}>Service</span>
                      <div style={{ fontWeight: 600, color: "var(--admin-accent)" }}>{booking.serviceName}</div>
                      {booking.serviceSnapshot?.priceDiscounted != null && (
                        <div style={{ fontSize: 11, color: "var(--admin-success)", fontWeight: 700 }}>
                          ₹{booking.serviceSnapshot.priceDiscounted.toLocaleString("en-IN")}
                        </div>
                      )}
                    </div>
                    <div>
                      <span style={{ color: "var(--admin-text-muted)", fontSize: 11 }}>Date & Time</span>
                      <div style={{ fontWeight: 600 }}>
                        {new Date(booking.bookingDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--admin-text-secondary)" }}>{booking.bookingTime}</div>
                    </div>
                  </div>

                  {/* Actions row */}
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      borderTop: "1px solid var(--admin-border)",
                      paddingTop: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    {activeTab === "deleted" ? (
                      <>
                        <button
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          style={{ flex: 1, color: "var(--admin-success)" }}
                          onClick={() => handleRestore(booking._id)}
                        >
                          <MdRestore size={16} /> Restore
                        </button>
                        <button
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDelete(booking)}
                          title="Permanent Delete"
                        >
                          <MdDeleteForever size={16} /> Delete Permanently
                        </button>
                      </>
                    ) : (
                      <>
                        <select
                          value={booking.status}
                          onChange={(e) => updateStatus(booking._id, e.target.value)}
                          className="admin-select"
                          style={{
                            padding: "6px 24px 6px 8px",
                            fontSize: 12,
                            borderRadius: 8,
                            height: "auto",
                            flex: "1 1 120px",
                          }}
                        >
                          <option value="Pending">⏳ Pending</option>
                          <option value="Confirmed">✅ Confirmed</option>
                          <option value="Cancelled">❌ Cancelled</option>
                        </select>
                        <a
                          href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                            `Hi ${booking.customerName}, regarding your PartyFly booking for ${booking.serviceName}...`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-btn admin-btn-sm"
                          style={{ background: "#25D366", color: "#fff" }}
                        >
                          <IoLogoWhatsapp size={15} />
                        </a>
                        <Link
                          href={`/admin/bookings/${booking._id}`}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                        >
                          <MdVisibility size={15} /> View
                        </Link>
                        {locked ? (
                          <button
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            style={{ opacity: 0.5, cursor: "not-allowed" }}
                            onClick={() =>
                              showToast(
                                "🔒 Confirmed upcoming bookings cannot be deleted. Change status to Cancelled first if needed.",
                                "warning"
                              )
                            }
                            title="Locked"
                          >
                            <MdLock size={15} color="var(--admin-warning)" />
                          </button>
                        ) : (
                          <button
                            className="admin-btn admin-btn-danger admin-btn-sm"
                            onClick={() => handleDelete(booking)}
                            title="Delete"
                          >
                            <MdDelete size={15} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Results count ────────────────────────────── */}
          <div style={{ marginTop: 16, fontSize: 12, color: "var(--admin-text-muted)", textAlign: "center" }}>
            Showing {filtered.length} of {bookings.length}{" "}
            {activeTab === "deleted" ? "recycled" : "active"} booking
            {bookings.length !== 1 ? "s" : ""}
          </div>
        </>
      )}

      {/* Inline style for spin animation */}
      <style>{`
        .admin-spin-icon { animation: admin-spin 0.8s linear infinite; }
      `}</style>
    </div>
  );
}
