"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/admin/toast";
import Modal from "@/components/admin/modal";
import ImageUpload from "@/components/admin/image-upload";
import { MdAdd, MdEdit, MdDelete } from "react-icons/md";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: "", slug: "", icon: "", imageUrl: "", imageDeleteUrl: "", description: "", gradient: "from-gray-500 to-gray-700", count: 0, isActive: true });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();
      setCategories(data.categories || []);
    } catch { showToast("Failed to load", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm({ name: "", slug: "", icon: "", imageUrl: "", imageDeleteUrl: "", description: "", gradient: "from-gray-500 to-gray-700", count: 0, isActive: true });
    setModalOpen(true);
  }

  function openEdit(cat: any) {
    setEditing(cat);
    setForm({ name: cat.name, slug: cat.slug, icon: cat.icon || "", imageUrl: cat.imageUrl || "", imageDeleteUrl: cat.imageDeleteUrl || "", description: cat.description || "", gradient: cat.gradient || "", count: cat.count || 0, isActive: cat.isActive ?? true });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/admin/categories/${editing._id}` : "/api/admin/categories";
      const method = editing ? "PATCH" : "POST";
      let payload: any = { ...form };

      if (editing) {
        // Compare with editing state to find changed fields
        const changes: any = {};
        for (const key in payload) {
          if (Object.prototype.hasOwnProperty.call(payload, key)) {
            const origVal = editing[key] ?? "";
            const curVal = payload[key] ?? "";
            if (origVal !== curVal) {
              changes[key] = payload[key];
            }
          }
        }

        if (Object.keys(changes).length === 0) {
          showToast("No changes to save!", "info");
          setModalOpen(false);
          setSaving(false);
          return;
        }
        payload = changes;
      }

      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showToast(editing ? "Category updated!" : "Category created!", "success");
      setModalOpen(false);
      load();
    } catch (err: any) { showToast(err.message, "error"); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this category?")) return;
    try {
      await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
      showToast("Deleted", "success");
      load();
    } catch { showToast("Failed", "error"); }
  }

  async function toggleActive(cat: any) {
    try {
      await fetch(`/api/admin/categories/${cat._id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      showToast(`${!cat.isActive ? "Activated" : "Deactivated"}`, "success");
      load();
    } catch { showToast("Failed", "error"); }
  }

  return (
    <div className="admin-animate-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Categories</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>Manage celebration categories</p>
        </div>
        <button className="admin-btn admin-btn-primary" onClick={openCreate}><MdAdd size={18} /> Add Category</button>
      </div>

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="admin-skeleton" style={{ height: 120, borderRadius: 12 }} />)}
        </div>
      ) : categories.length === 0 ? (
        <div className="admin-empty"><div className="admin-empty-icon">📂</div><p>No categories yet</p></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
          {categories.map((cat) => (
            <div key={cat._id} className="admin-card" style={{ padding: 12 }}>
              <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
                {cat.imageUrl ? (
                  <img src={cat.imageUrl} alt={cat.name} style={{ width: 48, height: 48, borderRadius: 12, objectFit: "cover" }} />
                ) : (
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: "var(--admin-accent-soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>
                    {cat.icon || "📁"}
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{cat.name}</div>
                  <div style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>{cat.slug} • {cat.count}+ themes</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button className={`admin-toggle ${cat.isActive ? "active" : ""}`} onClick={() => toggleActive(cat)} />
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => openEdit(cat)}><MdEdit size={16} /></button>
                  <button className="admin-btn admin-btn-ghost admin-btn-sm" style={{ color: "var(--admin-danger)" }} onClick={() => handleDelete(cat._id)}><MdDelete size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Category" : "New Category"} footer={
        <><button className="admin-btn admin-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
        <button className="admin-btn admin-btn-primary" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save"}</button></>
      }>
        <form onSubmit={handleSave}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div><label className="admin-label">Name *</label><input className="admin-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") }))} required /></div>
            <div><label className="admin-label">Icon (emoji)</label><input className="admin-input" value={form.icon} onChange={e => setForm(p => ({ ...p, icon: e.target.value }))} placeholder="🎂" /></div>
            <ImageUpload value={form.imageUrl} deleteUrl={form.imageDeleteUrl} onChange={(url, deleteUrl) => setForm(p => ({ ...p, imageUrl: url, imageDeleteUrl: deleteUrl || "" }))} />
            <div><label className="admin-label">Description</label><textarea className="admin-textarea" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} /></div>
            <div><label className="admin-label">Gradient</label><input className="admin-input" value={form.gradient} onChange={e => setForm(p => ({ ...p, gradient: e.target.value }))} placeholder="from-pink-500 to-rose-600" /></div>
            <div><label className="admin-label">Theme Count</label><input className="admin-input" type="number" value={form.count} onChange={e => setForm(p => ({ ...p, count: Number(e.target.value) }))} /></div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
