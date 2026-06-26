"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/admin/toast";
import ImageUpload from "@/components/admin/image-upload";

export default function CreateServicePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [featureInput, setFeatureInput] = useState("");
  const [form, setForm] = useState({
    title: "", slug: "", description: "", category: "", priceActual: "", priceDiscounted: "",
    location: "Kolkata", duration: "", imageUrl: "", features: [] as string[],
    isActive: true, isFeatured: false, theme: "",
  });

  useEffect(() => {
    fetch("/api/admin/categories").then(r => r.json()).then(d => setCategories(d.categories || []));
  }, []);

  function updateField(field: string, value: any) {
    setForm(prev => {
      const updated = { ...prev, [field]: value };
      if (field === "title" && !prev.slug) {
        updated.slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      }
      return updated;
    });
  }

  function addFeature() {
    if (featureInput.trim()) {
      setForm(prev => ({ ...prev, features: [...prev.features, featureInput.trim()] }));
      setFeatureInput("");
    }
  }

  function removeFeature(index: number) {
    setForm(prev => ({ ...prev, features: prev.features.filter((_, i) => i !== index) }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const body = { ...form, priceActual: Number(form.priceActual), priceDiscounted: Number(form.priceDiscounted) };
      const res = await fetch("/api/admin/services", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showToast("Service created!", "success");
      router.push("/admin/services");
    } catch (err: any) { showToast(err.message || "Failed to create", "error"); }
    finally { setLoading(false); }
  }

  return (
    <div className="admin-animate-in" style={{ maxWidth: 720, margin: "0 auto" }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 24 }}>Create New Service</h2>

      <form onSubmit={handleSubmit}>
        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Basic Info</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <label className="admin-label">Title *</label>
              <input className="admin-input" value={form.title} onChange={e => updateField("title", e.target.value)} required placeholder="Birthday Balloon Decoration" />
            </div>
            <div>
              <label className="admin-label">Slug *</label>
              <input className="admin-input" value={form.slug} onChange={e => updateField("slug", e.target.value)} required placeholder="birthday-balloon-decoration" />
            </div>
            <div>
              <label className="admin-label">Category *</label>
              <select className="admin-select" value={form.category} onChange={e => updateField("category", e.target.value)} required>
                <option value="">Select category</option>
                {categories.map(c => <option key={c._id} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label className="admin-label">Description *</label>
              <textarea className="admin-textarea" value={form.description} onChange={e => updateField("description", e.target.value)} required placeholder="Describe the service..." rows={3} />
            </div>
          </div>
        </div>

        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Pricing & Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label className="admin-label">Actual Price (₹) *</label>
              <input className="admin-input" type="number" value={form.priceActual} onChange={e => updateField("priceActual", e.target.value)} required placeholder="2500" />
            </div>
            <div>
              <label className="admin-label">Discounted Price (₹) *</label>
              <input className="admin-input" type="number" value={form.priceDiscounted} onChange={e => updateField("priceDiscounted", e.target.value)} required placeholder="1999" />
            </div>
            <div>
              <label className="admin-label">Location</label>
              <input className="admin-input" value={form.location} onChange={e => updateField("location", e.target.value)} placeholder="Kolkata" />
            </div>
            <div>
              <label className="admin-label">Duration *</label>
              <input className="admin-input" value={form.duration} onChange={e => updateField("duration", e.target.value)} required placeholder="2-3 hours" />
            </div>
            <div>
              <label className="admin-label">Theme Tag</label>
              <input className="admin-input" value={form.theme} onChange={e => updateField("theme", e.target.value)} placeholder="jungle, unicorn, etc." />
            </div>
          </div>
        </div>

        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Image</h3>
          <ImageUpload value={form.imageUrl} onChange={(url) => updateField("imageUrl", url)} />
        </div>

        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Features</h3>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <input className="admin-input" value={featureInput} onChange={e => setFeatureInput(e.target.value)} placeholder="Add a feature..." onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addFeature(); } }} />
            <button type="button" className="admin-btn admin-btn-secondary" onClick={addFeature}>Add</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {form.features.map((f, i) => (
              <span key={i} className="admin-badge admin-badge-info" style={{ cursor: "pointer", padding: "5px 10px" }} onClick={() => removeFeature(i)}>
                {f} ✕
              </span>
            ))}
          </div>
        </div>

        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Options</h3>
          <div style={{ display: "flex", gap: 24 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14 }}>
              <button type="button" className={`admin-toggle ${form.isActive ? "active" : ""}`} onClick={() => updateField("isActive", !form.isActive)} />
              Active
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14 }}>
              <button type="button" className={`admin-toggle ${form.isFeatured ? "active" : ""}`} onClick={() => updateField("isFeatured", !form.isFeatured)} />
              Featured
            </label>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={() => router.back()}>Cancel</button>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={loading}>
            {loading ? <><span className="admin-spinner" /> Creating...</> : "Create Service"}
          </button>
        </div>
      </form>
    </div>
  );
}
