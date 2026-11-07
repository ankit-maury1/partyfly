"use client";

import { useEffect, useState, useMemo } from "react";
import { useToast } from "@/components/admin/toast";
import Modal from "@/components/admin/modal";
import CreatableMultiSelect, { type CreatableOption } from "@/components/admin/creatable-multi-select";
import { MdAdd, MdEdit, MdDelete, MdStar } from "react-icons/md";

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: "", initials: "", rating: 5, review: "", serviceUsed: "", isActive: true });
  const [serviceOptions, setServiceOptions] = useState<CreatableOption[]>([]);

  useEffect(() => {
    fetch("/api/admin/services?limit=100")
      .then((r) => r.json())
      .then((data) => {
        const sList: CreatableOption[] = (data.services || []).map((s: any) => ({
          label: s.title,
          value: s.title,
          icon: "🎉",
        }));
        setServiceOptions(sList);
      })
      .catch(() => {});
  }, []);

  async function load() {
    setLoading(true);
    try { const res = await fetch("/api/admin/testimonials"); const d = await res.json(); setTestimonials(d.testimonials || []); }
    catch { showToast("Failed to load", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm({ name: "", initials: "", rating: 5, review: "", serviceUsed: "", isActive: true });
    setModalOpen(true);
  }

  function openEdit(t: any) {
    setEditing(t);
    setForm({ name: t.name, initials: t.initials, rating: t.rating, review: t.review, serviceUsed: t.serviceUsed || "", isActive: t.isActive ?? true });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/admin/testimonials/${editing._id}` : "/api/admin/testimonials";
      const method = editing ? "PATCH" : "POST";
      let body: any = { ...form };
      if (!body.initials && body.name) {
        body.initials = body.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
      }

      if (editing) {
        // Compare with editing state to find changed fields
        const changes: any = {};
        for (const key in body) {
          if (Object.prototype.hasOwnProperty.call(body, key)) {
            const origVal = editing[key] ?? "";
            const curVal = body[key] ?? "";
            if (origVal !== curVal) {
              changes[key] = body[key];
            }
          }
        }

        if (Object.keys(changes).length === 0) {
          showToast("No changes to save!", "info");
          setModalOpen(false);
          setSaving(false);
          return;
        }
        body = changes;
      }

      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showToast(editing ? "Updated!" : "Created!", "success");
      setModalOpen(false); load();
    } catch (err: any) { showToast(err.message, "error"); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this testimonial?")) return;
    try { await fetch(`/api/admin/testimonials/${id}`, { method: "DELETE" }); showToast("Deleted", "success"); load(); }
    catch { showToast("Failed", "error"); }
  }

  async function toggleActive(t: any) {
    try {
      await fetch(`/api/admin/testimonials/${t._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !t.isActive }) });
      showToast(`${!t.isActive ? "Activated" : "Deactivated"}`, "success"); load();
    } catch { showToast("Failed", "error"); }
  }

  return (
    <div className="admin-animate-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Testimonials</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>Manage client reviews</p>
        </div>
        <button className="admin-btn admin-btn-primary" onClick={openCreate}><MdAdd size={18} /> Add Testimonial</button>
      </div>

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="admin-skeleton" style={{ height: 160, borderRadius: 12 }} />)}
        </div>
      ) : testimonials.length === 0 ? (
        <div className="admin-empty"><div className="admin-empty-icon">—</div><p>No testimonials yet</p></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
          {testimonials.map((t) => (
            <div key={t._id} className="admin-card" style={{ padding: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: "linear-gradient(135deg, var(--admin-gradient-start), var(--admin-gradient-mid))",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "white", fontWeight: 700, fontSize: 12,
                  }}>{t.initials}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{t.name}</div>
                    <div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{t.serviceUsed}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 1, color: "var(--admin-warning)" }}>
                  {Array.from({ length: t.rating }).map((_, i) => <MdStar key={i} size={14} />)}
                </div>
              </div>
              <p style={{ fontSize: 13, color: "var(--admin-text-secondary)", lineHeight: 1.5, marginBottom: 12, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                &ldquo;{t.review}&rdquo;
              </p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--admin-border)", paddingTop: 10 }}>
                <button className={`admin-toggle ${t.isActive ? "active" : ""}`} onClick={() => toggleActive(t)} />
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => openEdit(t)}><MdEdit size={16} /></button>
                  <button className="admin-btn admin-btn-ghost admin-btn-sm" style={{ color: "var(--admin-danger)" }} onClick={() => handleDelete(t._id)}><MdDelete size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Testimonial" : "New Testimonial"} footer={
        <><button className="admin-btn admin-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
        <button className="admin-btn admin-btn-primary" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save"}</button></>
      }>
        <form onSubmit={handleSave}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div><label className="admin-label">Name *</label><input className="admin-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required /></div>
              <div><label className="admin-label">Initials</label><input className="admin-input" value={form.initials} onChange={e => setForm(p => ({ ...p, initials: e.target.value }))} placeholder="Auto-generated" /></div>
            </div>
            <div><label className="admin-label">Rating</label>
              <div style={{ display: "flex", gap: 4 }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} type="button" onClick={() => setForm(p => ({ ...p, rating: n }))}
                    style={{ background: "none", border: "none", cursor: "pointer", fontSize: 24, color: n <= form.rating ? "var(--admin-warning)" : "var(--admin-text-muted)" }}>★</button>
                ))}
              </div>
            </div>
            <div><label className="admin-label">Review *</label><textarea className="admin-textarea" value={form.review} onChange={e => setForm(p => ({ ...p, review: e.target.value }))} required rows={3} /></div>
            <div>
              <label className="admin-label">Service Used</label>
              <CreatableMultiSelect
                options={serviceOptions}
                value={form.serviceUsed ? [form.serviceUsed] : []}
                onChange={(vals) => setForm((p) => ({ ...p, serviceUsed: vals[0] || "" }))}
                single={true}
                placeholder="Select decoration service or type custom..."
                emptyLabel="No matching services. Hit Enter to create."
                onCreate={async (label) => ({ label: label.trim(), value: label.trim(), icon: "🎉" })}
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
