"use client";

import { useEffect, useState } from "react";
import { MdPowerSettingsNew, MdSave, MdWarningAmber, MdCheckCircle } from "react-icons/md";
import { adminApi } from "@/lib/admin-api";
import { useToast } from "@/components/admin/toast";

const DEFAULT_MESSAGE = "This website is taken down please visit again soon";

interface SiteStatusState {
  isDown: boolean;
  message: string;
  updatedAt: string | null;
  updatedBy: string;
}

export default function WebsiteStatusPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<SiteStatusState>({
    isDown: false,
    message: DEFAULT_MESSAGE,
    updatedAt: null,
    updatedBy: "",
  });
  const [messageInput, setMessageInput] = useState(DEFAULT_MESSAGE);

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        const data = await adminApi<{ status: SiteStatusState }>("/api/admin/site-status");
        if (!active) return;
        setStatus(data.status);
        setMessageInput(data.status.message || DEFAULT_MESSAGE);
      } catch (error) {
        if (!active) return;
        showToast(
          error instanceof Error ? error.message : "Failed to load website status",
          "error"
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStatus();
    return () => {
      active = false;
    };
  }, [showToast]);

  async function updateWebsiteStatus(nextIsDown: boolean) {
    if (nextIsDown && !status.isDown) {
      const confirmed = window.confirm(
        "Are you sure you want to take down the entire website? All public pages and APIs will show the takedown message until you bring it back online."
      );
      if (!confirmed) return;
    }

    setSaving(true);
    try {
      const data = await adminApi<{ status: SiteStatusState }>("/api/admin/site-status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isDown: nextIsDown,
          message: messageInput.trim() || DEFAULT_MESSAGE,
        }),
      });
      setStatus(data.status);
      setMessageInput(data.status.message);
      showToast(
        data.status.isDown
          ? "Website is now taken down for all visitors"
          : "Website is now live again",
        data.status.isDown ? "warning" : "success"
      );
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Failed to update website status",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
        <div className="admin-spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Current Status Card */}
      <div
        className="admin-card"
        style={{
          padding: 24,
          border: status.isDown
            ? "1px solid var(--admin-danger)"
            : "1px solid var(--admin-border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: status.isDown ? "var(--admin-danger-soft)" : "rgba(16, 185, 129, 0.14)",
                color: status.isDown ? "var(--admin-danger)" : "#10b981",
              }}
            >
              {status.isDown ? <MdWarningAmber size={26} /> : <MdCheckCircle size={26} />}
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--admin-text-muted)" }}>
                Superadmin Control
              </div>
              <h2 style={{ margin: "2px 0 4px", fontSize: 20, fontWeight: 700, color: "var(--admin-text)" }}>
                Website Status:{" "}
                <span style={{ color: status.isDown ? "var(--admin-danger)" : "#10b981" }}>
                  {status.isDown ? "TAKEN DOWN" : "LIVE"}
                </span>
              </h2>
              <p style={{ margin: 0, fontSize: 13, color: "var(--admin-text-secondary)" }}>
                {status.isDown
                  ? "All website routes and APIs are currently blocked with your takedown message."
                  : "All website routes are currently live and accessible to visitors."}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => updateWebsiteStatus(!status.isDown)}
            className={status.isDown ? "admin-btn admin-btn-primary" : "admin-btn"}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              fontWeight: 600,
              background: status.isDown ? "#10b981" : "var(--admin-danger)",
              color: "#ffffff",
              border: "none",
              cursor: saving ? "not-allowed" : "pointer",
            }}
          >
            <MdPowerSettingsNew size={18} />
            {saving
              ? "Updating..."
              : status.isDown
                ? "Bring Website Online"
                : "Take Website Down"}
          </button>
        </div>

        {status.updatedAt && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--admin-border)", fontSize: 12, color: "var(--admin-text-muted)" }}>
            Last updated: {new Date(status.updatedAt).toLocaleString()}
            {status.updatedBy ? ` by ${status.updatedBy}` : ""}
          </div>
        )}
      </div>

      {/* Custom Message Card */}
      <div className="admin-card" style={{ padding: 24 }}>
        <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, color: "var(--admin-text)" }}>
          Customized Takedown Message
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--admin-text-secondary)" }}>
          This message will be displayed on every route when the website is taken down.
        </p>

        <textarea
          rows={4}
          value={messageInput}
          onChange={(e) => setMessageInput(e.target.value)}
          placeholder={DEFAULT_MESSAGE}
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 10,
            border: "1px solid var(--admin-border)",
            background: "var(--admin-bg)",
            color: "var(--admin-text)",
            fontSize: 14,
            lineHeight: 1.6,
            resize: "vertical",
          }}
        />

        <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setMessageInput(DEFAULT_MESSAGE)}
            disabled={saving}
          >
            Reset to Default
          </button>

          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={saving}
            onClick={() => updateWebsiteStatus(status.isDown)}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <MdSave size={17} />
            {saving ? "Saving..." : "Save Message"}
          </button>
        </div>
      </div>
    </div>
  );
}
