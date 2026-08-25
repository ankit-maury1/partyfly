"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/admin/toast";
import Modal from "@/components/admin/modal";
import ImageUpload from "@/components/admin/image-upload";
import { MdAdd, MdEdit, MdDelete } from "react-icons/md";

export default function KidsThemesPage() {
  const [themes, setThemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: "", slug: "", imageUrl: "", imageDeleteUrl: "", isActive: true, gender: "both" });

  async function load() {
    setLoading(true);
    try { const res = await fetch("/api/admin/kids-themes"); const d = await res.json(); setThemes(d.themes || []); }
    catch { showToast("Failed to load", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setSelectedFile(null);
    setForm({ name: "", slug: "", imageUrl: "", imageDeleteUrl: "", isActive: true, gender: "both" });
    setModalOpen(true);
  }

  function openEdit(t: any) {
    setEditing(t);
    setSelectedFile(null);
    setForm({ name: t.name, slug: t.slug, imageUrl: t.imageUrl || "", imageDeleteUrl: t.imageDeleteUrl || "", isActive: t.isActive ?? true, gender: t.gender || "both" });
    setModalOpen(true);
  }

  function handleCloseModal() {
    setModalOpen(false);
    setSelectedFile(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      let finalImageUrl = form.imageUrl;
      let finalImageDeleteUrl = form.imageDeleteUrl;

      // 1. If a new image file was picked, upload it to ImgBB (converted to WebP @ 65% quality)
      if (selectedFile) {
        const formData = new FormData();
        formData.append("image", selectedFile);
        const uploadRes = await fetch("/api/admin/upload?type=kids-theme", {
          method: "POST",
          body: formData,
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadData.error || "Failed to upload image");

        finalImageUrl = uploadData.url;
        finalImageDeleteUrl = uploadData.deleteUrl || "";

        // Delete the previous image from ImgBB if one existed
        if (editing?.imageDeleteUrl) {
          fetch("/api/admin/upload/delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ deleteUrl: editing.imageDeleteUrl }),
          }).catch((err) => console.warn("Failed to delete previous image:", err));
        }
      } else if (editing?.imageDeleteUrl && !form.imageUrl) {
        // Image was removed by user
        fetch("/api/admin/upload/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deleteUrl: editing.imageDeleteUrl }),
        }).catch((err) => console.warn("Failed to delete removed image:", err));
        finalImageUrl = "";
        finalImageDeleteUrl = "";
      }

      // 2. Commit changes to Database
      const url = editing ? `/api/admin/kids-themes/${editing._id}` : "/api/admin/kids-themes";
      const method = editing ? "PATCH" : "POST";
      
      let payload: any = {
        ...form,
        imageUrl: finalImageUrl,
        imageDeleteUrl: finalImageDeleteUrl,
      };

      if (editing) {
        // Compare with editing state to find changed fields
        const changes: any = {};
        for (const key in payload) {
          if (Object.prototype.hasOwnProperty.call(payload, key)) {
            // Normalize undefined to empty string to prevent false-positives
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

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Save failed");
      }

      showToast(editing ? "Theme updated successfully!" : "Theme created successfully!", "success");
      setModalOpen(false);
      setSelectedFile(null);
      load();
    } catch (err: any) {
      showToast(err.message || "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this theme?")) return;
    try { await fetch(`/api/admin/kids-themes/${id}`, { method: "DELETE" }); showToast("Deleted", "success"); load(); }
    catch { showToast("Failed", "error"); }
  }

  async function toggleActive(t: any) {
    try {
      await fetch(`/api/admin/kids-themes/${t._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !t.isActive }) });
      showToast(`${!t.isActive ? "Activated" : "Deactivated"}`, "success"); load();
    } catch { showToast("Failed", "error"); }
  }

  return (
    <div className="admin-animate-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Kids Themes</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>Manage children&apos;s party themes</p>
        </div>
        <button className="admin-btn admin-btn-primary" onClick={openCreate}><MdAdd size={18} /> Add Theme</button>
      </div>

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="admin-skeleton" style={{ height: 140, borderRadius: 12 }} />)}
        </div>
      ) : themes.length === 0 ? (
        <div className="admin-empty"><div className="admin-empty-icon">🧸</div><p>No kids themes yet</p></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
          {themes.map((t) => (
            <div key={t._id} className="admin-card" style={{ padding: 10, textAlign: "center" }}>
              {t.imageUrl ? (
                <img src={t.imageUrl} alt={t.name} style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover", margin: "0 auto 10px" }} />
              ) : (
                <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--admin-accent-soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, color: "var(--admin-accent)", margin: "0 auto 10px" }}>
                  {t.name?.[0]?.toUpperCase() || "T"}
                </div>
              )}
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{t.name}</div>
              <div style={{ fontSize: 11, color: "var(--admin-text-muted)", marginBottom: 4 }}>{t.slug}</div>
              <div style={{ display: "inline-block", fontSize: 10, padding: "2px 6px", borderRadius: 4, background: "var(--admin-bg-alt)", border: "1px solid var(--admin-border)", marginBottom: 10, textTransform: "capitalize" }}>
                Gender: {t.gender || "both"}
              </div>
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8 }}>
                <button className={`admin-toggle ${t.isActive ? "active" : ""}`} onClick={() => toggleActive(t)} />
                <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => openEdit(t)}><MdEdit size={15} /></button>
                <button className="admin-btn admin-btn-ghost admin-btn-sm" style={{ color: "var(--admin-danger)" }} onClick={() => handleDelete(t._id)}><MdDelete size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={handleCloseModal} title={editing ? "Edit Theme" : "New Theme"} footer={
        <><button className="admin-btn admin-btn-secondary" onClick={handleCloseModal} disabled={saving}>Cancel</button>
          <button className="admin-btn admin-btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? (selectedFile ? "Uploading & Saving..." : "Saving...") : "Save"}
          </button></>
      }>
        <form onSubmit={handleSave}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div><label className="admin-label">Name *</label><input className="admin-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") }))} required /></div>
            <div>
              <label className="admin-label">Gender</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setForm(p => ({ ...p, gender: "both" }))}
                  style={{
                    flex: 1, padding: "8px", borderRadius: "8px", border: "1px solid", fontWeight: 600, fontSize: "13px", cursor: "pointer",
                    backgroundColor: form.gender === "both" ? "var(--admin-accent)" : "transparent",
                    color: form.gender === "both" ? "#fff" : "var(--admin-text-muted)",
                    borderColor: form.gender === "both" ? "var(--admin-accent)" : "var(--admin-border)",
                    transition: "all 0.2s"
                  }}
                >
                  Both (Unisex)
                </button>
                <button
                  type="button"
                  onClick={() => setForm(p => ({ ...p, gender: "boy" }))}
                  style={{
                    flex: 1, padding: "8px", borderRadius: "8px", border: "1px solid", fontWeight: 600, fontSize: "13px", cursor: "pointer",
                    backgroundColor: form.gender === "boy" ? "#3b82f6" : "transparent",
                    color: form.gender === "boy" ? "#fff" : "var(--admin-text-muted)",
                    borderColor: form.gender === "boy" ? "#3b82f6" : "var(--admin-border)",
                    transition: "all 0.2s"
                  }}
                >
                  Boy
                </button>
                <button
                  type="button"
                  onClick={() => setForm(p => ({ ...p, gender: "girl" }))}
                  style={{
                    flex: 1, padding: "8px", borderRadius: "8px", border: "1px solid", fontWeight: 600, fontSize: "13px", cursor: "pointer",
                    backgroundColor: form.gender === "girl" ? "#ec4899" : "transparent",
                    color: form.gender === "girl" ? "#fff" : "var(--admin-text-muted)",
                    borderColor: form.gender === "girl" ? "#ec4899" : "var(--admin-border)",
                    transition: "all 0.2s"
                  }}
                >
                  Girl
                </button>
              </div>
            </div>
            <ImageUpload
              uploadType="kids-theme"
              deferUpload={true}
              value={form.imageUrl}
              deleteUrl={form.imageDeleteUrl}
              onFileSelect={setSelectedFile}
              onChange={(url, deleteUrl) => setForm(p => ({ ...p, imageUrl: url, imageDeleteUrl: deleteUrl || "" }))}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
