"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/admin/toast";
import { formatPhoneDisplay, formatWhatsAppNumber } from "@/lib/phone";

export default function SiteConfigPage() {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("brand");
  const { showToast } = useToast();

  const [initialConfig, setInitialConfig] = useState<any>(null);

  // Deep comparison to find only changed fields
  function getChangedFields(original: any, current: any) {
    const changes: any = {};
    for (const key in current) {
      if (Object.prototype.hasOwnProperty.call(current, key)) {
        const origVal = original?.[key];
        const curVal = current[key];
        
        if (Array.isArray(curVal) && Array.isArray(origVal)) {
          if (JSON.stringify(curVal) !== JSON.stringify(origVal)) {
            changes[key] = curVal;
          }
        } else if (curVal !== null && typeof curVal === "object" && origVal !== null && typeof origVal === "object") {
          const subChanges = getChangedFields(origVal, curVal);
          if (Object.keys(subChanges).length > 0) {
            changes[key] = subChanges;
          }
        } else if (curVal !== origVal) {
          changes[key] = curVal;
        }
      }
    }
    return changes;
  }

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/site-config");
      const data = await res.json();
      setConfig(data.config || {});
      setInitialConfig(data.config || {});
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
      const payload = getChangedFields(initialConfig, config);
      if (Object.keys(payload).length === 0) {
        showToast("No changes to save!", "info");
        setSaving(false);
        return;
      }

      const res = await fetch("/api/admin/site-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error);
      }
      showToast("Configuration saved!", "success");
      // Update initialConfig with current config to reset change tracking
      setInitialConfig(JSON.parse(JSON.stringify(config)));
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  // Update a nested two-level field: config[section][field] = value
  function updateConfig(section: string, field: string, value: any) {
    setConfig((prev: any) => ({
      ...prev,
      [section]: {
        ...(prev[section] || {}),
        [field]: value,
      },
    }));
  }

  // Update a deeply nested field: config[section][sub][field] = value
  function updateDeep(section: string, sub: string, field: string, value: any) {
    setConfig((prev: any) => ({
      ...prev,
      [section]: {
        ...(prev[section] || {}),
        [sub]: {
          ...((prev[section] || {})[sub] || {}),
          [field]: value,
        },
      },
    }));
  }

  // Update a top-level field: config[field] = value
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
    { id: "cta", label: "CTA Banner" },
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

          {/* ── BRAND ─────────────────────────────────────────── */}
          {activeTab === "brand" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div><label className="admin-label">Brand Name</label><input className="admin-input" value={config?.brand?.name || ""} onChange={e => updateConfig("brand", "name", e.target.value)} /></div>
                <div><label className="admin-label">Logo Letter</label><input className="admin-input" value={config?.brand?.logoLetter || ""} onChange={e => updateConfig("brand", "logoLetter", e.target.value)} /></div>
              </div>
              <div><label className="admin-label">Tagline</label><input className="admin-input" value={config?.brand?.tagline || ""} onChange={e => updateConfig("brand", "tagline", e.target.value)} /></div>
              <div><label className="admin-label">Company Location (shown in footer)</label><textarea className="admin-textarea" value={config?.brand?.location || ""} onChange={e => updateConfig("brand", "location", e.target.value)} rows={2} /></div>
            </div>
          )}

          {/* ── CONTACT & SOCIAL ──────────────────────────────── */}
          {activeTab === "contact" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: "var(--admin-text)" }}>Contact Details</h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="admin-label">WhatsApp Number (e.g., 918318238708)</label>
                    <input
                      className="admin-input"
                      value={typeof config?.contact?.whatsapp === "object" ? (config?.contact?.whatsapp?.number || "") : (config?.contact?.whatsapp || "")}
                      onChange={e => updateConfig("contact", "whatsapp", {
                        ...(typeof config?.contact?.whatsapp === "object" ? config.contact.whatsapp : {}),
                        number: e.target.value,
                        displayNumber: formatPhoneDisplay(e.target.value),
                        defaultMessage: config?.contact?.whatsapp?.defaultMessage || "Hi! I want to book a decoration.",
                      })}
                      onBlur={() => {
                        const raw = typeof config?.contact?.whatsapp === "object" ? config?.contact?.whatsapp?.number : config?.contact?.whatsapp;
                        if (raw) {
                          updateConfig("contact", "whatsapp", {
                            ...(typeof config?.contact?.whatsapp === "object" ? config.contact.whatsapp : {}),
                            number: formatWhatsAppNumber(raw),
                            displayNumber: formatPhoneDisplay(raw),
                            defaultMessage: config?.contact?.whatsapp?.defaultMessage || "Hi! I want to book a decoration.",
                          });
                        }
                      }}
                    />
                    <span style={{ fontSize: 11, color: "var(--admin-text-muted)", marginTop: 4, display: "block" }}>
                      Display format: {formatPhoneDisplay(typeof config?.contact?.whatsapp === "object" ? config?.contact?.whatsapp?.number : config?.contact?.whatsapp)}
                    </span>
                  </div>
                  <div>
                    <label className="admin-label">Phone (displayed in menu/footer)</label>
                    <input
                      className="admin-input"
                      value={config?.contact?.phone || ""}
                      onChange={e => updateConfig("contact", "phone", e.target.value)}
                      onBlur={() => {
                        if (config?.contact?.phone) {
                          updateConfig("contact", "phone", formatPhoneDisplay(config.contact.phone));
                        }
                      }}
                    />
                    <span style={{ fontSize: 11, color: "var(--admin-text-muted)", marginTop: 4, display: "block" }}>
                      Display format: {formatPhoneDisplay(config?.contact?.phone)}
                    </span>
                  </div>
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

          {/* ── SEO & GLOBAL ──────────────────────────────────── */}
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

          {/* ── HERO SECTION ──────────────────────────────────── */}
          {activeTab === "hero" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div><label className="admin-label">Top Badge Text</label><input className="admin-input" value={config?.hero?.badge || ""} onChange={e => updateConfig("hero", "badge", e.target.value)} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div><label className="admin-label">Main Heading</label><input className="admin-input" value={config?.hero?.heading || ""} onChange={e => updateConfig("hero", "heading", e.target.value)} /></div>
                <div><label className="admin-label">Heading Highlight (gradient text)</label><input className="admin-input" value={config?.hero?.headingHighlight || ""} onChange={e => updateConfig("hero", "headingHighlight", e.target.value)} /></div>
              </div>
              <div><label className="admin-label">Description</label><textarea className="admin-textarea" value={config?.hero?.description || ""} onChange={e => updateConfig("hero", "description", e.target.value)} rows={3} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div><label className="admin-label">Primary Button Text</label><input className="admin-input" value={config?.hero?.primaryCta?.label || ""} onChange={e => updateDeep("hero", "primaryCta", "label", e.target.value)} /></div>
                <div><label className="admin-label">Primary Button Link</label><input className="admin-input" value={config?.hero?.primaryCta?.href || ""} onChange={e => updateDeep("hero", "primaryCta", "href", e.target.value)} /></div>
              </div>
              <div><label className="admin-label">Secondary Button Text (WhatsApp)</label><input className="admin-input" value={config?.hero?.secondaryCta?.label || ""} onChange={e => updateDeep("hero", "secondaryCta", "label", e.target.value)} /></div>
            </div>
          )}

          {/* ── SECTION HEADINGS ──────────────────────────────── */}
          {activeTab === "sections" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: "var(--admin-text)" }}>Categories Section</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div><label className="admin-label">Heading</label><input className="admin-input" value={config?.categoriesSection?.heading || ""} onChange={e => updateConfig("categoriesSection", "heading", e.target.value)} /></div>
                  <div><label className="admin-label">Subtitle</label><input className="admin-input" value={config?.categoriesSection?.subtitle || ""} onChange={e => updateConfig("categoriesSection", "subtitle", e.target.value)} /></div>
                </div>
              </div>
              <div style={{ height: 1, background: "var(--admin-border)" }} />
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: "var(--admin-text)" }}>Testimonials Section</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div><label className="admin-label">Heading</label><input className="admin-input" value={config?.testimonialsSection?.heading || ""} onChange={e => updateConfig("testimonialsSection", "heading", e.target.value)} /></div>
                  <div><label className="admin-label">Subtitle</label><input className="admin-input" value={config?.testimonialsSection?.subtitle || ""} onChange={e => updateConfig("testimonialsSection", "subtitle", e.target.value)} /></div>
                </div>
              </div>
            </div>
          )}

          {/* ── CTA BANNER ────────────────────────────────────── */}
          {activeTab === "cta" && (
            <div className="admin-animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <p style={{ fontSize: 12, color: "var(--admin-text-muted)", marginBottom: 4 }}>
                This banner appears at the bottom of the home page.
              </p>
              <div><label className="admin-label">Heading</label><input className="admin-input" value={config?.ctaBanner?.heading || ""} onChange={e => updateConfig("ctaBanner", "heading", e.target.value)} /></div>
              <div><label className="admin-label">Description</label><textarea className="admin-textarea" value={config?.ctaBanner?.description || ""} onChange={e => updateConfig("ctaBanner", "description", e.target.value)} rows={3} /></div>
              <div><label className="admin-label">Button Label</label><input className="admin-input" value={config?.ctaBanner?.ctaLabel || ""} onChange={e => updateConfig("ctaBanner", "ctaLabel", e.target.value)} /></div>
            </div>
          )}

        </form>
      </div>
    </div>
  );
}
