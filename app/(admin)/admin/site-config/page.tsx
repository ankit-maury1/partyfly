"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/admin/toast";

export default function SiteConfigPage() {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("brand");
  const { showToast } = useToast();

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/site-config");
      const data = await res.json();
      setConfig(data.config || {});
    } catch {
      showToast("Failed to load configuration", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/site-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error);
      }
      showToast("Configuration saved!", "success");
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  function updateConfig(section: string, field: string, value: any) {
    setConfig((prev: any) => ({
      ...prev,
      [section]: {
        ...(prev[section] || {}),
        [field]: value,
      },
    }));
  }

  function updateFlat(field: string, value: any) {
    setConfig((prev: any) => ({ ...prev, [field]: value }));
  }

  if (loading) {
    return (
      <div className="admin-animate-in">
        <div className="admin-skeleton" style={{ height: 60, marginBottom: 20, borderRadius: 12 }} />
        <div className="admin-skeleton" style={{ height: 400, borderRadius: 16 }} />
      </div>
    );
  }

  const tabs = [
    { id: "brand", label: "Brand Info" },
    { id: "contact", label: "Contact & Social" },
    { id: "seo", label: "SEO & Global" },
    { id: "hero", label: "Hero Section" },
    { id: "sections", label: "Section Headings" },
  ];

  return (
    <div className="admin-animate-in" style={{ maxWidth: 860, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Site Configuration</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>Manage global website content</p>
        </div>
        <button className="admin-btn admin-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? <><span className="admin-spinner" /> Saving...</> : "Save Changes"}
        </button>
      </div>

      <div className="admin-card">
        <div style={{ display: "flex", overflowX: "auto", borderBottom: "1px solid var(--admin-border)", padding: "0 8px" }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                background: "transparent",
                border: "none",
                padding: "16px 20px",
                fontSize: 14,
                fontWeight: 600,
                color: activeTab === t.id ? "var(--admin-accent)" : "var(--admin-text-secondary)",
                borderBottom: `2px solid ${activeTab === t.id ? "var(--admin-accent)" : "transparent"}`,
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.2s ease",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave} style={{ padding: 16 }}>
          {/* BRAND */}
          {activeTab === "brand" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div><label className="admin-label">Brand Name</label><input className="admin-input" value={config?.brand?.name || ""} onChange={e => updateConfig("brand", "name", e.target.value)} /></div>
                <div><label className="admin-label">Logo Letter</label><input className="admin-input" value={config?.brand?.logoLetter || ""} onChange={e => updateConfig("brand", "logoLetter", e.target.value)} /></div>
              </div>
              <div><label className="admin-label">Tagline</label><input className="admin-input" value={config?.brand?.tagline || ""} onChange={e => updateConfig("brand", "tagline", e.target.value)} /></div>
              <div><label className="admin-label">Company Location</label><textarea className="admin-textarea" value={config?.brand?.location || ""} onChange={e => updateConfig("brand", "location", e.target.value)} rows={2} /></div>
            </div>
          )}

          {/* CONTACT & SOCIAL */}
          {activeTab === "contact" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: "var(--admin-text)" }}>Contact Details</h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div><label className="admin-label">WhatsApp Number (e.g., 919876543210)</label><input className="admin-input" value={config?.contact?.whatsapp || ""} onChange={e => updateConfig("contact", "whatsapp", e.target.value)} /></div>
                  <div><label className="admin-label">Phone</label><input className="admin-input" value={config?.contact?.phone || ""} onChange={e => updateConfig("contact", "phone", e.target.value)} /></div>
                  <div style={{ gridColumn: "1 / -1" }}><label className="admin-label">Email</label><input className="admin-input" value={config?.contact?.email || ""} onChange={e => updateConfig("contact", "email", e.target.value)} /></div>
                </div>
              </div>
              <div style={{ height: 1, background: "var(--admin-border)" }} />
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: "var(--admin-text)" }}>Social Links</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div><label className="admin-label">Instagram URL</label><input className="admin-input" value={config?.social?.instagram || ""} onChange={e => updateConfig("social", "instagram", e.target.value)} /></div>
                  <div><label className="admin-label">Facebook URL</label><input className="admin-input" value={config?.social?.facebook || ""} onChange={e => updateConfig("social", "facebook", e.target.value)} /></div>
                  <div><label className="admin-label">YouTube URL</label><input className="admin-input" value={config?.social?.youtube || ""} onChange={e => updateConfig("social", "youtube", e.target.value)} /></div>
                </div>
              </div>
            </div>
          )}

          {/* SEO */}
          {activeTab === "seo" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div><label className="admin-label">Default SEO Title</label><input className="admin-input" value={config?.seo?.title || ""} onChange={e => updateConfig("seo", "title", e.target.value)} /></div>
              <div><label className="admin-label">Default SEO Description</label><textarea className="admin-textarea" value={config?.seo?.description || ""} onChange={e => updateConfig("seo", "description", e.target.value)} rows={3} /></div>
              <div><label className="admin-label">SEO Keywords (comma separated)</label><textarea className="admin-textarea" value={config?.seo?.keywords || ""} onChange={e => updateConfig("seo", "keywords", e.target.value)} rows={2} /></div>
              
              <div style={{ marginTop: 16 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14 }}>
                  <button type="button" className={`admin-toggle ${config?.maintenanceMode ? "active" : ""}`} onClick={() => updateFlat("maintenanceMode", !config?.maintenanceMode)} />
                  Enable Maintenance Mode (Hides public site)
                </label>
              </div>
            </div>
          )}

          {/* HERO */}
          {activeTab === "hero" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div><label className="admin-label">Top Badge Text</label><input className="admin-input" value={config?.hero?.badge || ""} onChange={e => updateConfig("hero", "badge", e.target.value)} /></div>
              <div><label className="admin-label">Main Heading</label><input className="admin-input" value={config?.hero?.heading || ""} onChange={e => updateConfig("hero", "heading", e.target.value)} /></div>
              <div><label className="admin-label">Description</label><textarea className="admin-textarea" value={config?.hero?.description || ""} onChange={e => updateConfig("hero", "description", e.target.value)} rows={3} /></div>
              
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div><label className="admin-label">Primary Button Text</label><input className="admin-input" value={config?.hero?.primaryButtonText || ""} onChange={e => updateConfig("hero", "primaryButtonText", e.target.value)} /></div>
                <div><label className="admin-label">Secondary Button Text</label><input className="admin-input" value={config?.hero?.secondaryButtonText || ""} onChange={e => updateConfig("hero", "secondaryButtonText", e.target.value)} /></div>
              </div>
            </div>
          )}

          {/* SECTIONS */}
          {activeTab === "sections" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div><label className="admin-label">Categories Section Heading</label><input className="admin-input" value={config?.sections?.categoriesHeading || ""} onChange={e => updateConfig("sections", "categoriesHeading", e.target.value)} /></div>
              <div><label className="admin-label">Featured Services Heading</label><input className="admin-input" value={config?.sections?.featuredHeading || ""} onChange={e => updateConfig("sections", "featuredHeading", e.target.value)} /></div>
              <div><label className="admin-label">Testimonials Heading</label><input className="admin-input" value={config?.sections?.testimonialsHeading || ""} onChange={e => updateConfig("sections", "testimonialsHeading", e.target.value)} /></div>
              <div><label className="admin-label">Bottom CTA Banner Text</label><textarea className="admin-textarea" value={config?.sections?.ctaText || ""} onChange={e => updateConfig("sections", "ctaText", e.target.value)} rows={2} /></div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
