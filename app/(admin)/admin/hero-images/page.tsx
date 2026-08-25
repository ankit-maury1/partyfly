"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/admin/toast";
import Modal from "@/components/admin/modal";
import ImageUpload from "@/components/admin/image-upload";
import { MdAdd, MdEdit, MdDelete, MdDragIndicator } from "react-icons/md";

export default function HeroImagesPage() {
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const [form, setForm] = useState({ title: "", url: "", imageDeleteUrl: "", order: 0, isActive: true });

  async function load() {
    setLoading(true);
    try { const res = await fetch("/api/admin/hero-images"); const d = await res.json(); setImages(d.images || []); }
    catch { showToast("Failed to load", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm({ title: "", url: "", imageDeleteUrl: "", order: images.length, isActive: true });
    setModalOpen(true);
  }

  function openEdit(img: any) {
    setEditing(img);
    setForm({ title: img.title, url: img.url, imageDeleteUrl: img.imageDeleteUrl || "", order: img.order, isActive: img.isActive ?? true });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const endpoint = editing ? `/api/admin/hero-images/${editing._id}` : "/api/admin/hero-images";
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

      const res = await fetch(endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showToast(editing ? "Updated!" : "Created!", "success");
      setModalOpen(false); load();
    } catch (err: any) { showToast(err.message, "error"); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this hero image?")) return;
    try { await fetch(`/api/admin/hero-images/${id}`, { method: "DELETE" }); showToast("Deleted", "success"); load(); }
    catch { showToast("Failed", "error"); }
  }

  async function toggleActive(img: any) {
    try {
      await fetch(`/api/admin/hero-images/${img._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !img.isActive }) });
      showToast(`${!img.isActive ? "Activated" : "Deactivated"}`, "success"); load();
    } catch { showToast("Failed", "error"); }
  }

  async function updateOrder(id: string, newOrder: number) {
    try {
      await fetch(`/api/admin/hero-images/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: newOrder }) });
      load();
    } catch { showToast("Failed to reorder", "error"); }
  }

  return (
    <div className="admin-animate-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Hero Images</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>Manage homepage carousel images</p>
        </div>
        <button className="admin-btn admin-btn-primary" onClick={openCreate}><MdAdd size={18} /> Add Image</button>
      </div>

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="admin-skeleton" style={{ height: 100, borderRadius: 12 }} />)}
        </div>
      ) : images.length === 0 ? (
        <div className="admin-empty"><div className="admin-empty-icon">🖼️</div><p>No hero images yet</p></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {images.map((img, idx) => (
            <div key={img._id} className="admin-card" style={{ padding: 10, display: "flex", gap: 14, alignItems: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                <MdDragIndicator size={20} style={{ color: "var(--admin-text-muted)" }} />
                <input
                  type="number"
                  className="admin-input"
                  style={{ width: 48, padding: "4px 6px", textAlign: "center", fontSize: 12 }}
                  value={img.order}
                  onChange={(e) => updateOrder(img._id, Number(e.target.value))}
                  min={0}
                />
              </div>
              <img src={img.url} alt={img.title} style={{ width: 120, height: 68, borderRadius: 10, objectFit: "cover", flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{img.title}</div>
                <div style={{ fontSize: 11, color: "var(--admin-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{img.url}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                <button className={`admin-toggle ${img.isActive ? "active" : ""}`} onClick={() => toggleActive(img)} />
                <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => openEdit(img)}><MdEdit size={16} /></button>
                <button className="admin-btn admin-btn-ghost admin-btn-sm" style={{ color: "var(--admin-danger)" }} onClick={() => handleDelete(img._id)}><MdDelete size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Hero Image" : "New Hero Image"} footer={
        <><button className="admin-btn admin-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
        <button className="admin-btn admin-btn-primary" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save"}</button></>
      }>
        <form onSubmit={handleSave}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div><label className="admin-label">Title *</label><input className="admin-input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="Summer Sale Banner" /></div>
            <ImageUpload value={form.url} deleteUrl={form.imageDeleteUrl} onChange={(url, deleteUrl) => setForm(p => ({ ...p, url, imageDeleteUrl: deleteUrl || "" }))} label="Hero Image *" />
            <div><label className="admin-label">Display Order</label><input className="admin-input" type="number" value={form.order} onChange={e => setForm(p => ({ ...p, order: Number(e.target.value) }))} min={0} /></div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
