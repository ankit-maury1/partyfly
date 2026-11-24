"use client";

import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/components/admin/toast";
import {
  MdSearch,
  MdRefresh,
  MdChatBubbleOutline,
  MdDevices,
  MdLocationOn,
  MdClose,
  MdChevronLeft,
  MdChevronRight,
  MdWarning,
  MdErrorOutline,
  MdAccessTime,
  MdFingerprint,
} from "react-icons/md";

// ── Types ─────────────────────────────────────────────────────────────

interface ChatSessionSummary {
  sessionId: string;
  deviceId: string;
  title?: string;
  browser: string;
  os: string;
  deviceModel: string;
  country: string;
  city: string;
  region: string;
  messageCount: number;
  deletedByUser: boolean;
  createdAt: string;
  updatedAt: string;
  messages?: { role: "user" | "model"; text: string; timestamp: string }[];
}

interface FullChatSession extends ChatSessionSummary {
  rawIp?: string;
  userAgent?: string;
  messages: {
    role: "user" | "model";
    text: string;
    services?: {
      id?: string;
      title: string;
      price: number;
      originalPrice?: number;
      location?: string;
      url: string;
    }[];
    timestamp: string;
  }[];
}

// ── Helpers ───────────────────────────────────────────────────────────

function formatDateTime(dateStr: string): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    return d.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

function formatRelativeTime(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return "";
  } catch {
    return "";
  }
}

const PAGE_SIZE = 20;

export default function AdminChatHistoryPage() {
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedSession, setSelectedSession] = useState<FullChatSession | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const { showToast } = useToast();

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({
        offset: String(offset),
        limit: String(PAGE_SIZE),
      });
      if (search) q.set("search", search);

      const res = await fetch(`/api/admin/chat-history?${q.toString()}`);
      if (!res.ok) {
        throw new Error(`Failed to load chat history (${res.status})`);
      }
      const data = await res.json();
      setSessions(data.sessions || []);
      setTotal(data.total || 0);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load chats";
      setError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }, [offset, search, showToast]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    setSearch(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearch("");
    setOffset(0);
  };

  const openSessionModal = async (sessionId: string) => {
    setModalLoading(true);
    setSelectedSession(null);
    try {
      const res = await fetch("/api/admin/chat-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      if (!res.ok) {
        throw new Error("Failed to load conversation details");
      }
      const data = await res.json();
      setSelectedSession(data.session);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load session";
      showToast(message, "error");
    } finally {
      setModalLoading(false);
    }
  };

  const startCount = total === 0 ? 0 : offset + 1;
  const endCount = Math.min(offset + PAGE_SIZE, total);

  return (
    <div className="admin-animate-in" style={{ paddingBottom: 40 }}>
      {/* ── Page Header ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: "var(--admin-text)",
              margin: 0,
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <MdChatBubbleOutline size={28} style={{ color: "var(--admin-accent)" }} />
            Chat Analytics
          </h1>
          <p
            style={{
              fontSize: 13,
              color: "var(--admin-text-secondary)",
              margin: "4px 0 0",
            }}
          >
            Review customer AI chat interactions, customer inquiries, device profiles, and location telemetry.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button
            onClick={() => fetchSessions()}
            disabled={loading}
            className="admin-btn admin-btn-secondary admin-btn-sm"
            style={{ display: "flex", alignItems: "center", gap: 6 }}
          >
            <MdRefresh size={16} className={loading ? "admin-spin-icon" : ""} /> Refresh
          </button>
        </div>
      </div>

      {/* ── Search Bar ── */}
      <div
        style={{
          background: "var(--admin-surface)",
          border: "1px solid var(--admin-border)",
          borderRadius: 16,
          padding: "16px 20px",
          marginBottom: 20,
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <form
          onSubmit={handleSearchSubmit}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flex: 1,
            minWidth: 260,
            maxWidth: 520,
          }}
        >
          <div
            style={{
              position: "relative",
              flex: 1,
              display: "flex",
              alignItems: "center",
            }}
          >
            <MdSearch
              size={18}
              style={{
                position: "absolute",
                left: 12,
                color: "var(--admin-text-muted)",
              }}
            />
            <input
              type="text"
              placeholder="Search by message content..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="admin-input"
              style={{
                paddingLeft: 38,
                paddingRight: searchInput ? 36 : 14,
                width: "100%",
                height: 40,
                borderRadius: 10,
              }}
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                style={{
                  position: "absolute",
                  right: 10,
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--admin-text-muted)",
                  display: "flex",
                  padding: 4,
                }}
              >
                <MdClose size={16} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="admin-btn admin-btn-primary admin-btn-sm"
            style={{ height: 40, padding: "0 18px", borderRadius: 10 }}
          >
            Search
          </button>
        </form>

        <div style={{ fontSize: 13, color: "var(--admin-text-secondary)" }}>
          Showing <strong style={{ color: "var(--admin-text)" }}>{startCount}-{endCount}</strong> of{" "}
          <strong style={{ color: "var(--admin-text)" }}>{total}</strong> total chats
        </div>
      </div>

      {/* ── Content: Error | Skeleton | Empty | Table ── */}
      {error ? (
        <div
          className="admin-empty"
          style={{
            padding: 48,
            textAlign: "center",
            background: "var(--admin-surface)",
            borderRadius: 16,
            border: "1px solid var(--admin-border)",
          }}
        >
          <MdErrorOutline size={44} style={{ color: "var(--admin-danger)", margin: "0 auto 12px" }} />
          <p style={{ fontWeight: 700, fontSize: 16, color: "var(--admin-text)", margin: 0 }}>
            Failed to load chat history
          </p>
          <p style={{ fontSize: 13, color: "var(--admin-text-secondary)", marginTop: 6, marginBottom: 16 }}>
            {error}
          </p>
          <button
            onClick={() => fetchSessions()}
            className="admin-btn admin-btn-primary admin-btn-sm"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <MdRefresh size={16} /> Retry
          </button>
        </div>
      ) : loading ? (
        <div
          style={{
            background: "var(--admin-surface)",
            borderRadius: 16,
            border: "1px solid var(--admin-border)",
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="admin-skeleton" style={{ height: 52, borderRadius: 10 }} />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div
          className="admin-empty"
          style={{
            padding: 56,
            textAlign: "center",
            background: "var(--admin-surface)",
            borderRadius: 16,
            border: "1px solid var(--admin-border)",
          }}
        >
          <div className="admin-empty-icon" style={{ fontSize: 44, marginBottom: 12 }}>
            💬
          </div>
          <p style={{ fontWeight: 700, fontSize: 17, color: "var(--admin-text)", margin: 0 }}>
            No chat sessions found
          </p>
          <p style={{ fontSize: 13, color: "var(--admin-text-secondary)", marginTop: 6 }}>
            {search
              ? "No chat sessions match your search keyword. Try a different query or clear filters."
              : "User conversations with the Partyfly assistant will automatically appear here."}
          </p>
          {search && (
            <button
              onClick={handleClearSearch}
              className="admin-btn admin-btn-secondary admin-btn-sm"
              style={{ marginTop: 16 }}
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div
          style={{
            background: "var(--admin-surface)",
            borderRadius: 16,
            border: "1px solid var(--admin-border)",
            overflow: "hidden",
          }}
        >
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date/Time</th>
                  <th>Device Info</th>
                  <th>Location</th>
                  <th>Messages</th>
                  <th>Preview</th>
                  <th>Deleted?</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((sess) => {
                  const deviceInfo =
                    [sess.os, sess.browser, sess.deviceModel].filter(Boolean).join(" · ") ||
                    "Unknown Device";

                  const locationInfo =
                    [sess.city, sess.country].filter(Boolean).join(", ") || "Unknown";

                  const rawFirstMsg = sess.messages?.[0]?.text || "No message text";
                  const previewText =
                    rawFirstMsg.length > 50 ? `${rawFirstMsg.slice(0, 50)}...` : rawFirstMsg;

                  const relativeTime = formatRelativeTime(sess.updatedAt || sess.createdAt);

                  return (
                    <tr
                      key={sess.sessionId}
                      onClick={() => openSessionModal(sess.sessionId)}
                      style={{ cursor: "pointer" }}
                      title="Click to view full conversation details"
                    >
                      {/* Date/Time */}
                      <td style={{ whiteSpace: "nowrap" }}>
                        <div style={{ fontWeight: 600, color: "var(--admin-text)" }}>
                          {formatDateTime(sess.updatedAt || sess.createdAt)}
                        </div>
                        {relativeTime && (
                          <div
                            style={{
                              fontSize: 11,
                              color: "var(--admin-text-muted)",
                              marginTop: 2,
                              display: "flex",
                              alignItems: "center",
                              gap: 3,
                            }}
                          >
                            <MdAccessTime size={12} /> {relativeTime}
                          </div>
                        )}
                      </td>

                      {/* Device Info */}
                      <td style={{ maxWidth: 220 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            color: "var(--admin-text)",
                            fontWeight: 500,
                          }}
                        >
                          <MdDevices size={16} style={{ color: "var(--admin-accent)", flexShrink: 0 }} />
                          <span
                            style={{
                              textOverflow: "ellipsis",
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              fontSize: 13,
                            }}
                            title={deviceInfo}
                          >
                            {deviceInfo}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 10,
                            color: "var(--admin-text-muted)",
                            marginTop: 2,
                            fontFamily: "monospace",
                          }}
                        >
                          ID: {sess.deviceId ? `${sess.deviceId.slice(0, 12)}…` : "—"}
                        </div>
                      </td>

                      {/* Location */}
                      <td style={{ maxWidth: 180 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            color: "var(--admin-text)",
                            fontSize: 13,
                          }}
                        >
                          <MdLocationOn size={16} style={{ color: "var(--admin-success)", flexShrink: 0 }} />
                          <span
                            style={{
                              textOverflow: "ellipsis",
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                            }}
                            title={locationInfo}
                          >
                            {locationInfo}
                          </span>
                        </div>
                      </td>

                      {/* Messages Badge */}
                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "3px 10px",
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 700,
                            background: "var(--admin-accent-soft)",
                            color: "var(--admin-accent)",
                            border: "1px solid var(--admin-accent-glow)",
                          }}
                        >
                          {sess.messageCount} {sess.messageCount === 1 ? "msg" : "msgs"}
                        </span>
                      </td>

                      {/* Preview / Topic Column */}
                      <td style={{ maxWidth: 280 }}>
                        <div
                          style={{
                            fontWeight: 600,
                            color: "var(--admin-text)",
                            fontSize: 13,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                          title={sess.title || rawFirstMsg}
                        >
                          {sess.title || rawFirstMsg}
                        </div>
                        {sess.title && (
                          <div
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              color: "var(--admin-text-secondary)",
                              fontSize: 11,
                              marginTop: 2,
                            }}
                            title={rawFirstMsg}
                          >
                            {previewText}
                          </div>
                        )}
                      </td>

                      {/* Deleted? Column */}
                      <td>
                        {sess.deletedByUser ? (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "3px 9px",
                              borderRadius: 10,
                              fontSize: 11,
                              background: "var(--admin-danger-soft)",
                              color: "var(--admin-danger)",
                              border: "1px solid rgba(239, 68, 68, 0.25)",
                              fontWeight: 600,
                              whiteSpace: "nowrap",
                            }}
                            title="Visitor deleted this conversation from their local browser history. It is preserved for admin sales analytics."
                          >
                            (hidden by user)
                          </span>
                        ) : (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              padding: "3px 8px",
                              fontSize: 11,
                              color: "var(--admin-text-muted)",
                            }}
                          >
                            No
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ── Mobile Cards View ─────────────────────────────── */}
          <div className="admin-cards-view" style={{ display: "none", flexDirection: "column", gap: 12 }}>
            {sessions.map((sess) => {
              const deviceInfo =
                [sess.os, sess.browser, sess.deviceModel].filter(Boolean).join(" · ") ||
                "Unknown Device";
              const locationInfo =
                [sess.city, sess.country].filter(Boolean).join(", ") || "Unknown";
              const rawFirstMsg = sess.messages?.[0]?.text || "No message text";
              const previewText =
                rawFirstMsg.length > 80 ? `${rawFirstMsg.slice(0, 80)}...` : rawFirstMsg;
              const relativeTime = formatRelativeTime(sess.updatedAt || sess.createdAt);

              return (
                <button
                  key={sess.sessionId}
                  type="button"
                  className="admin-card"
                  onClick={() => openSessionModal(sess.sessionId)}
                  style={{
                    width: "100%",
                    padding: 16,
                    textAlign: "left",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 12,
                    background: "var(--admin-surface)",
                    color: "inherit",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--admin-text)" }}>
                        {sess.title || rawFirstMsg}
                      </div>
                      {relativeTime && (
                        <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4, color: "var(--admin-text-muted)", fontSize: 11 }}>
                          <MdAccessTime size={12} /> {relativeTime}
                        </div>
                      )}
                    </div>
                    <span
                      style={{
                        flexShrink: 0,
                        padding: "3px 8px",
                        borderRadius: 12,
                        background: "var(--admin-accent-soft)",
                        color: "var(--admin-accent)",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      {sess.messageCount} {sess.messageCount === 1 ? "msg" : "msgs"}
                    </span>
                  </div>

                  <div style={{ fontSize: 12, color: "var(--admin-text-secondary)", lineHeight: 1.5, marginBottom: 10 }}>
                    {previewText}
                  </div>

                  <div style={{ display: "grid", gap: 6, fontSize: 12, color: "var(--admin-text-secondary)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <MdDevices size={15} style={{ color: "var(--admin-accent)", flexShrink: 0 }} />
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{deviceInfo}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <MdLocationOn size={15} style={{ color: "var(--admin-success)", flexShrink: 0 }} />
                      <span>{locationInfo}</span>
                    </div>
                  </div>

                  {sess.deletedByUser && (
                    <div style={{ marginTop: 10, color: "var(--admin-danger)", fontSize: 11, fontWeight: 700 }}>
                      Hidden by user
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── Pagination Footer ── */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 20px",
              borderTop: "1px solid var(--admin-border)",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ fontSize: 13, color: "var(--admin-text-secondary)" }}>
              Showing {startCount}-{endCount} of {total} total chats
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                disabled={offset === 0 || loading}
                onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
                className="admin-btn admin-btn-secondary admin-btn-sm"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  opacity: offset === 0 ? 0.4 : 1,
                  cursor: offset === 0 ? "not-allowed" : "pointer",
                }}
              >
                <MdChevronLeft size={16} /> Previous
              </button>

              <button
                disabled={offset + PAGE_SIZE >= total || loading}
                onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                className="admin-btn admin-btn-secondary admin-btn-sm"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  opacity: offset + PAGE_SIZE >= total ? 0.4 : 1,
                  cursor: offset + PAGE_SIZE >= total ? "not-allowed" : "pointer",
                }}
              >
                Next <MdChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Full Conversation Modal ── */}
      {(selectedSession || modalLoading) && (
        <div
          className="admin-modal-overlay"
          onClick={() => {
            if (!modalLoading) setSelectedSession(null);
          }}
          style={{ display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <div
            className="admin-modal"
            style={{
              maxWidth: 760,
              width: "100%",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              margin: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="admin-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--admin-text)" }}>
                  {selectedSession?.title ? selectedSession.title : "Full Conversation & Device Details"}
                </h3>
                {selectedSession && (
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--admin-text-muted)",
                      marginTop: 3,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <MdFingerprint size={13} />
                    Session ID: <span style={{ fontFamily: "monospace" }}>{selectedSession.sessionId}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="admin-btn-ghost"
                aria-label="Close modal"
                style={{
                  width: 32,
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "var(--admin-text-muted)",
                  border: "none",
                  background: "transparent",
                  borderRadius: 8,
                }}
              >
                <MdClose size={20} />
              </button>
            </div>

            {/* Modal Warning Banner if deletedByUser */}
            {selectedSession?.deletedByUser && (
              <div
                style={{
                  background: "var(--admin-danger-soft)",
                  borderBottom: "1px solid rgba(239, 68, 68, 0.25)",
                  padding: "10px 20px",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: "var(--admin-danger)",
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <MdWarning size={18} style={{ flexShrink: 0 }} />
                <span>User deleted this from their history</span>
              </div>
            )}

            {/* Modal Body */}
            <div
              className="admin-modal-body"
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "18px 20px",
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              {modalLoading ? (
                <div style={{ padding: 48, textAlign: "center" }}>
                  <div className="admin-spinner" style={{ margin: "0 auto 12px", width: 28, height: 28 }} />
                  <div style={{ color: "var(--admin-text-secondary)", fontSize: 13 }}>
                    Loading conversation transcript...
                  </div>
                </div>
              ) : selectedSession ? (
                <>
                  {/* Device Details Section */}
                  <div
                    style={{
                      background: "var(--admin-surface)",
                      border: "1px solid var(--admin-border)",
                      borderRadius: 14,
                      padding: "14px 16px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        color: "var(--admin-text-muted)",
                        marginBottom: 10,
                      }}
                    >
                      Device &amp; Telemetry Details
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: 12,
                        fontSize: 12,
                      }}
                    >
                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>OS: </span>
                        <strong style={{ color: "var(--admin-text)" }}>{selectedSession.os || "Unknown"}</strong>
                      </div>

                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Browser: </span>
                        <strong style={{ color: "var(--admin-text)" }}>{selectedSession.browser || "Unknown"}</strong>
                      </div>

                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Device Model: </span>
                        <strong style={{ color: "var(--admin-text)" }}>{selectedSession.deviceModel || "Unknown"}</strong>
                      </div>

                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Country: </span>
                        <strong style={{ color: "var(--admin-text)" }}>{selectedSession.country || "Unknown"}</strong>
                      </div>

                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>City: </span>
                        <strong style={{ color: "var(--admin-text)" }}>{selectedSession.city || "Unknown"}</strong>
                      </div>

                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Region: </span>
                        <strong style={{ color: "var(--admin-text)" }}>{selectedSession.region || "Unknown"}</strong>
                      </div>

                      <div style={{ gridColumn: "1 / -1" }}>
                        <span style={{ color: "var(--admin-text-muted)" }}>Session ID: </span>
                        <code
                          style={{
                            color: "var(--admin-accent)",
                            background: "var(--admin-surface-hover)",
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontSize: 11,
                          }}
                        >
                          {selectedSession.sessionId}
                        </code>
                      </div>

                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Created At: </span>
                        <span style={{ color: "var(--admin-text)" }}>{formatDateTime(selectedSession.createdAt)}</span>
                      </div>

                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Updated At: </span>
                        <span style={{ color: "var(--admin-text)" }}>{formatDateTime(selectedSession.updatedAt)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Messages Section */}
                  <div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        color: "var(--admin-text-muted)",
                        marginBottom: 12,
                      }}
                    >
                      Messages ({selectedSession.messages?.length || 0})
                    </div>

                    {(!selectedSession.messages || selectedSession.messages.length === 0) ? (
                      <div
                        style={{
                          textAlign: "center",
                          padding: 24,
                          color: "var(--admin-text-muted)",
                          fontSize: 13,
                        }}
                      >
                        No messages recorded in this session.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 12,
                        }}
                      >
                        {selectedSession.messages.map((msg, index) => {
                          const isUser = msg.role === "user";
                          return (
                            <div
                              key={index}
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: isUser ? "flex-end" : "flex-start",
                              }}
                            >
                              <div
                                style={{
                                  maxWidth: "85%",
                                  padding: "10px 14px",
                                  borderRadius: 16,
                                  fontSize: 13,
                                  lineHeight: 1.5,
                                  wordBreak: "break-word",
                                  background: isUser
                                    ? "linear-gradient(135deg, var(--admin-gradient-start), var(--admin-gradient-mid))"
                                    : "var(--admin-surface-hover)",
                                  color: isUser ? "#ffffff" : "var(--admin-text)",
                                  border: isUser ? "none" : "1px solid var(--admin-border)",
                                  borderTopRightRadius: isUser ? 2 : 16,
                                  borderTopLeftRadius: isUser ? 16 : 2,
                                  boxShadow: isUser ? "var(--admin-shadow-sm)" : "none",
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: 10,
                                    opacity: 0.8,
                                    marginBottom: 4,
                                    fontWeight: 700,
                                    textTransform: "uppercase",
                                    letterSpacing: "0.5px",
                                  }}
                                >
                                  {isUser ? "User" : "Partyfly AI Assistant"}
                                </div>
                                <div style={{ whiteSpace: "pre-wrap" }}>{msg.text}</div>
                              </div>

                              {/* Recommended Service Cards (if any) */}
                              {msg.services && msg.services.length > 0 && (
                                <div
                                  style={{
                                    marginTop: 8,
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 6,
                                    width: "100%",
                                    maxWidth: "85%",
                                  }}
                                >
                                  <div
                                    style={{
                                      fontSize: 11,
                                      fontWeight: 700,
                                      color: "var(--admin-accent)",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 4,
                                    }}
                                  >
                                    <span>📦 Recommended Packages Shown:</span>
                                  </div>
                                  {msg.services.map((srv, sIdx) => (
                                    <a
                                      key={sIdx}
                                      href={srv.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        padding: "8px 12px",
                                        borderRadius: 10,
                                        background: "var(--admin-surface)",
                                        border: "1px solid var(--admin-border)",
                                        textDecoration: "none",
                                        color: "var(--admin-text)",
                                        fontSize: 12,
                                        transition: "border-color 0.15s ease",
                                      }}
                                    >
                                      <span style={{ fontWeight: 600 }}>{srv.title}</span>
                                      <span style={{ color: "var(--admin-accent)", fontWeight: 700 }}>
                                        ₹{Number(srv.price).toLocaleString("en-IN")}
                                      </span>
                                    </a>
                                  ))}
                                </div>
                              )}
                              {msg.timestamp && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    color: "var(--admin-text-muted)",
                                    marginTop: 4,
                                    padding: "0 4px",
                                  }}
                                >
                                  {formatDateTime(msg.timestamp)}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="admin-modal-footer">
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
