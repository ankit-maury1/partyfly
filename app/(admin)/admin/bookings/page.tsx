"use client";

import { useEffect, useState, useMemo } from "react";
import { useToast } from "@/components/admin/toast";
import Link from "next/link";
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
} from "react-icons/md";

// ── Helpers ────────────────────────────────────────────────
function timeAgo(dateStr: string): string {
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

function statusBadge(status: string) {
  const map: Record<string, { bg: string; color: string; icon: typeof MdPending }> = {
    Pending: { bg: "var(--admin-warning-soft)", color: "var(--admin-warning)", icon: MdPending },
    Confirmed: { bg: "var(--admin-success-soft)", color: "var(--admin-success)", icon: MdCheckCircle },
    Cancelled: { bg: "var(--admin-danger-soft)", color: "var(--admin-danger)", icon: MdCancel },
  };
  const s = map[status] || map.Pending;
  const Icon = s.icon;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "4px 10px", borderRadius: 20, fontSize: 11,
      fontWeight: 700, background: s.bg, color: s.color,
      textTransform: "uppercase", letterSpacing: 0.5,
    }}>
      <Icon size={13} /> {status}
    </span>
  );
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const { showToast } = useToast();

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/bookings");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setBookings(data.bookings || []);
    } catch {
      showToast("Failed to load bookings", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // ── Filtered & Searched bookings ─────────────────────────
  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      const matchesStatus = statusFilter === "All" || b.status === statusFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        b.customerName?.toLowerCase().includes(q) ||
        b.customerEmail?.toLowerCase().includes(q) ||
        b.customerPhone?.includes(q) ||
        b.serviceName?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [bookings, search, statusFilter]);

  // ── Stats ────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === "Pending").length;
    const confirmed = bookings.filter((b) => b.status === "Confirmed").length;
    const cancelled = bookings.filter((b) => b.status === "Cancelled").length;
    return { total, pending, confirmed, cancelled };
  }, [bookings]);

  // ── Actions ──────────────────────────────────────────────
  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this booking? This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      showToast("Booking deleted", "success");
      load();
    } catch {
      showToast("Failed to delete booking", "error");
    }
  }

  async function updateStatus(id: string, status: string) {
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update");
      showToast(`Status updated to ${status}`, "success");
      load();
    } catch {
      showToast("Failed to update status", "error");
    }
  }

  return (
    <div className="admin-animate-in">
      {/* ── Header ────────────────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Bookings</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
            Manage and track customer booking requests
          </p>
        </div>
        <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={load} disabled={loading}>
          <MdRefresh size={16} className={loading ? "admin-spin-icon" : ""} /> Refresh
        </button>
      </div>

      {/* ── Stats Cards ──────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 24 }} className="admin-stagger">
        {[
          { label: "Total Bookings", value: stats.total, icon: MdEventNote, color: "var(--admin-accent)", bg: "var(--admin-accent-soft)" },
          { label: "Pending", value: stats.pending, icon: MdPending, color: "var(--admin-warning)", bg: "var(--admin-warning-soft)" },
          { label: "Confirmed", value: stats.confirmed, icon: MdCheckCircle, color: "var(--admin-success)", bg: "var(--admin-success-soft)" },
          { label: "Cancelled", value: stats.cancelled, icon: MdCancel, color: "var(--admin-danger)", bg: "var(--admin-danger-soft)" },
        ].map((stat) => (
          <div key={stat.label} className="admin-card" style={{ padding: 16, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: stat.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <stat.icon size={22} color={stat.color} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: stat.color, lineHeight: 1 }}>{loading ? "—" : stat.value}</div>
              <div style={{ fontSize: 11, color: "var(--admin-text-muted)", fontWeight: 600, marginTop: 2 }}>{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Search & Filter Bar ──────────────────────────── */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 260px" }}>
          <MdSearch size={18} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--admin-text-muted)" }} />
          <input
            className="admin-input"
            placeholder="Search by name, email, phone, or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 38 }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <MdFilterList size={18} color="var(--admin-text-muted)" />
          {["All", "Pending", "Confirmed", "Cancelled"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`admin-btn admin-btn-sm ${statusFilter === s ? "admin-btn-primary" : "admin-btn-secondary"}`}
              style={{ padding: "5px 12px", fontSize: 12 }}
            >
              {s}
            </button>
          ))}
        </div>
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
          <div className="admin-empty-icon">📅</div>
          <p style={{ fontWeight: 600, fontSize: 15 }}>
            {search || statusFilter !== "All" ? "No bookings match your filters" : "No bookings yet"}
          </p>
          <p style={{ fontSize: 13, marginTop: 4 }}>
            {search || statusFilter !== "All" ? "Try adjusting your search or filter" : "Bookings will appear here when customers submit requests"}
          </p>
        </div>
      ) : (
        <>
          {/* ── Desktop Table ────────────────────────────── */}
          <div className="admin-table-wrapper" style={{ background: "var(--admin-surface)", borderRadius: 16, border: "1px solid var(--admin-border)", overflow: "hidden" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Booking Date</th>
                  <th>Status</th>
                  <th>Received</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{booking.customerName}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 3 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, color: "var(--admin-text-muted)" }}>
                          <MdEmail size={12} /> {booking.customerEmail}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, color: "var(--admin-text-muted)" }}>
                          <MdPhone size={12} /> {booking.customerPhone}
                        </span>
                      </div>
                    </td>
                    <td>
                      <a
                        href={`/services/${booking.serviceSnapshot?.shortId ? `${booking.serviceSnapshot.slug}-${booking.serviceSnapshot.shortId}` : booking.serviceSnapshot?.slug || booking.serviceId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontWeight: 600, fontSize: 13, color: "var(--admin-accent)", textDecoration: "none" }}
                        title="View service page"
                      >
                        {booking.serviceName}
                      </a>
                      {booking.serviceSnapshot?.priceDiscounted != null && (
                        <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginTop: 2 }}>
                          ₹{booking.serviceSnapshot.priceDiscounted.toLocaleString("en-IN")}
                          {booking.serviceSnapshot.priceActual > booking.serviceSnapshot.priceDiscounted && (
                            <span style={{ textDecoration: "line-through", marginLeft: 6, opacity: 0.6 }}>
                              ₹{booking.serviceSnapshot.priceActual.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>
                        {new Date(booking.bookingDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>{booking.bookingTime}</div>
                    </td>
                    <td>
                      <select
                        value={booking.status}
                        onChange={(e) => updateStatus(booking._id, e.target.value)}
                        className="admin-select"
                        style={{ padding: "5px 28px 5px 10px", fontSize: 12, borderRadius: 8, height: "auto", width: "auto", minWidth: 110 }}
                      >
                        <option value="Pending">⏳ Pending</option>
                        <option value="Confirmed">✅ Confirmed</option>
                        <option value="Cancelled">❌ Cancelled</option>
                      </select>
                    </td>
                    <td>
                      <span style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>{timeAgo(booking.createdAt)}</span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        <Link href={`/admin/bookings/${booking._id}`} className="admin-btn admin-btn-ghost admin-btn-sm" title="View Details">
                          <MdVisibility size={16} />
                        </Link>
                        <button className="admin-btn admin-btn-ghost admin-btn-sm" style={{ color: "var(--admin-danger)" }} onClick={() => handleDelete(booking._id)} title="Delete">
                          <MdDelete size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── Mobile Cards ─────────────────────────────── */}
          <div className="admin-cards-view" style={{ display: "none", flexDirection: "column", gap: 12 }}>
            {filtered.map((booking) => (
              <div key={booking._id} className="admin-card" style={{ padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{booking.customerName}</div>
                    <div style={{ fontSize: 12, color: "var(--admin-text-muted)", marginTop: 2 }}>{booking.customerEmail}</div>
                  </div>
                  {statusBadge(booking.status)}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13, marginBottom: 12 }}>
                  <div>
                    <span style={{ color: "var(--admin-text-muted)", fontSize: 11 }}>Service</span>
                    <div>
                      <a
                        href={`/services/${booking.serviceSnapshot?.shortId ? `${booking.serviceSnapshot.slug}-${booking.serviceSnapshot.shortId}` : booking.serviceSnapshot?.slug || booking.serviceId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontWeight: 600, color: "var(--admin-accent)", textDecoration: "none" }}
                      >
                        {booking.serviceName}
                      </a>
                    </div>
                    {booking.serviceSnapshot?.priceDiscounted != null && (
                      <div style={{ fontSize: 11, color: "var(--admin-text-muted)", marginTop: 1 }}>
                        ₹{booking.serviceSnapshot.priceDiscounted.toLocaleString("en-IN")}
                      </div>
                    )}
                  </div>
                  <div>
                    <span style={{ color: "var(--admin-text-muted)", fontSize: 11 }}>Date & Time</span>
                    <div style={{ fontWeight: 500 }}>
                      {new Date(booking.bookingDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {booking.bookingTime}
                    </div>
                  </div>
                  <div>
                    <span style={{ color: "var(--admin-text-muted)", fontSize: 11 }}>Phone</span>
                    <div>{booking.customerPhone}</div>
                  </div>
                  <div>
                    <span style={{ color: "var(--admin-text-muted)", fontSize: 11 }}>Received</span>
                    <div>{timeAgo(booking.createdAt)}</div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, borderTop: "1px solid var(--admin-border)", paddingTop: 12 }}>
                  <select
                    value={booking.status}
                    onChange={(e) => updateStatus(booking._id, e.target.value)}
                    className="admin-select"
                    style={{ padding: "5px 28px 5px 10px", fontSize: 12, borderRadius: 8, height: "auto", flex: 1 }}
                  >
                    <option value="Pending">⏳ Pending</option>
                    <option value="Confirmed">✅ Confirmed</option>
                    <option value="Cancelled">❌ Cancelled</option>
                  </select>
                  <Link href={`/admin/bookings/${booking._id}`} className="admin-btn admin-btn-secondary admin-btn-sm">
                    <MdVisibility size={14} /> View
                  </Link>
                  <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => handleDelete(booking._id)}>
                    <MdDelete size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* ── Results count ────────────────────────────── */}
          <div style={{ marginTop: 16, fontSize: 12, color: "var(--admin-text-muted)", textAlign: "center" }}>
            Showing {filtered.length} of {bookings.length} booking{bookings.length !== 1 ? "s" : ""}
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
