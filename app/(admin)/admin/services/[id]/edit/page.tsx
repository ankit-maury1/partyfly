"use client";

import { useState, useEffect, use, useRef } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/admin/toast";
import ImageUpload from "@/components/admin/image-upload";
import MultiImageUpload, { ImageType } from "@/components/admin/multi-image-upload";
import Modal from "@/components/admin/modal";
import { MdAdd } from "react-icons/md";

export default function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [kidsThemes, setKidsThemes] = useState<any[]>([]);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [themeForm, setThemeForm] = useState({ name: "", slug: "", imageUrl: "", imageDeleteUrl: "", isActive: true });
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [savingCat, setSavingCat] = useState(false);
  const [catForm, setCatForm] = useState({ name: "", slug: "", icon: "", imageUrl: "", imageDeleteUrl: "", description: "", gradient: "from-gray-500 to-gray-700", count: 0, isActive: true });
  const [featureInput, setFeatureInput] = useState("");
  const [form, setForm] = useState({
    title: "", slug: "", description: "", category: [] as string[], priceActual: "", priceDiscounted: "",
    location: "Kolkata", duration: "", imageUrl: "", imageDeleteUrl: "", images: [] as ImageType[], features: [] as string[],
    isActive: true, isFeatured: false, theme: [] as string[],
  });

  const uploadedImagesRef = useRef<ImageType[]>([]);
  const originalImagesRef = useRef<ImageType[]>([]);
  const savedSuccessfullyRef = useRef<boolean>(false);
  const initialFormRef = useRef<any>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/admin/services/${id}`).then(r => r.json()),
      fetch("/api/admin/categories").then(r => r.json()),
      fetch("/api/admin/kids-themes").then(r => r.json()),
    ]).then(([serviceData, catData, kidsThemesData]) => {
      if (serviceData.service) {
        const s = serviceData.service;
        const initialImages = s.images?.length > 0 ? s.images : (s.imageUrl ? [{ url: s.imageUrl, deleteUrl: s.imageDeleteUrl || "" }] : []);
        originalImagesRef.current = initialImages;
        const initialFormValues = {
          title: s.title || "", slug: s.slug || "", description: s.description || "",
          category: Array.isArray(s.category) ? s.category : (s.category ? [s.category] : []), 
          priceActual: String(s.priceActual || ""),
          priceDiscounted: String(s.priceDiscounted || ""), location: s.location || "Kolkata",
          duration: s.duration || "Standard", imageUrl: s.imageUrl || "", imageDeleteUrl: s.imageDeleteUrl || "", 
          images: initialImages,
          features: s.features || [],
          isActive: s.isActive ?? true, isFeatured: s.isFeatured ?? false, 
          theme: Array.isArray(s.theme) ? s.theme : (s.theme ? [s.theme] : []),
        };
        initialFormRef.current = initialFormValues;
        setForm(initialFormValues);
      }
      setCategories(catData.categories || []);
      setKidsThemes(kidsThemesData.themes || []);
    }).finally(() => setFetching(false));
  }, [id]);

  useEffect(() => {
    const uploadedImages = uploadedImagesRef.current;
    const handleBeforeUnload = () => {
      if (!savedSuccessfullyRef.current && uploadedImages.length > 0) {
        uploadedImages.forEach(img => {
          if (img.deleteUrl) {
            fetch("/api/admin/upload/delete", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ deleteUrl: img.deleteUrl }),
              keepalive: true,
            }).catch(err => console.error("Failed to delete orphaned image on unload:", err));
          }
        });
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (!savedSuccessfullyRef.current && uploadedImages.length > 0) {
        uploadedImages.forEach(img => {
          if (img.deleteUrl) {
            fetch("/api/admin/upload/delete", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ deleteUrl: img.deleteUrl }),
            }).catch(err => console.error("Failed to delete orphaned image on unmount:", err));
          }
        });
      }
    };
  }, []);

  function updateImages(newImages: ImageType[]) {
    const existingUrls = new Set(form.images.map(img => img.url));
    newImages.forEach(img => {
      if (img.deleteUrl && !existingUrls.has(img.url)) {
        uploadedImagesRef.current.push({ url: img.url, deleteUrl: img.deleteUrl });
      }
    });

    // Sync uploadedImagesRef.current to remove any image that was removed from newImages
    const newImageUrls = new Set(newImages.map(img => img.url));
    uploadedImagesRef.current = uploadedImagesRef.current.filter(img => newImageUrls.has(img.url));

    updateField("images", newImages);
  }

  function updateField(field: string, value: any) {
    setForm(prev => {
      const updated = { ...prev, [field]: value };
      if (field === "title" && !prev.slug) {
        updated.slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      }
      return updated;
    });
  }

  function toggleArrayField(field: "category" | "theme", value: string) {
    setForm(prev => {
      const current = prev[field] as string[];
      const updated = current.includes(value) ? current.filter(item => item !== value) : [...current, value];
      return { ...prev, [field]: updated };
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
      if (form.category.length === 0) {
        showToast("Please select at least one category.", "error");
        setLoading(false);
        return;
      }
      
      const payload = { 
        ...form, 
        priceActual: Number(form.priceActual), 
        priceDiscounted: Number(form.priceDiscounted),
        imageUrl: form.images.length > 0 ? form.images[0].url : "",
        imageDeleteUrl: form.images.length > 0 ? form.images[0].deleteUrl : ""
      };

      const initialForm = initialFormRef.current;
      const initialPayload = {
        ...initialForm,
        priceActual: Number(initialForm?.priceActual || 0),
        priceDiscounted: Number(initialForm?.priceDiscounted || 0),
        imageUrl: initialForm?.images?.length > 0 ? initialForm.images[0].url : "",
        imageDeleteUrl: initialForm?.images?.length > 0 ? initialForm.images[0].deleteUrl : ""
      };

      const changes: any = {};
      for (const key in payload) {
        if (Object.prototype.hasOwnProperty.call(payload, key)) {
          const origVal = (initialPayload as any)[key];
          const curVal = (payload as any)[key];
          if (Array.isArray(curVal) && Array.isArray(origVal)) {
            if (JSON.stringify(curVal) !== JSON.stringify(origVal)) {
              changes[key] = curVal;
            }
          } else if (curVal !== null && typeof curVal === "object" && origVal !== null && typeof origVal === "object") {
            if (JSON.stringify(curVal) !== JSON.stringify(origVal)) {
              changes[key] = curVal;
            }
          } else if (origVal !== curVal) {
            changes[key] = curVal;
          }
        }
      }

      if (Object.keys(changes).length === 0) {
        showToast("No changes to save!", "info");
        setLoading(false);
        return;
      }

      const res = await fetch(`/api/admin/services/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }

      savedSuccessfullyRef.current = true;

      showToast("Service updated!", "success");
      router.push("/admin/services");
    } catch (err: any) { showToast(err.message || "Failed to update", "error"); }
    finally { setLoading(false); }
  }

  async function handleSaveTheme(e: React.FormEvent) {
    e.preventDefault();
    setSavingTheme(true);
    try {
      const res = await fetch("/api/admin/kids-themes", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(themeForm)
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      const newThemeData = await res.json();
      showToast("Theme created!", "success");
      const createdTheme = newThemeData.theme;
      const themeId = createdTheme.shortId ? `${createdTheme.slug}-${createdTheme.shortId}` : createdTheme.slug;
      setKidsThemes(prev => [...prev, createdTheme]);
      setForm(prev => ({ ...prev, theme: [...prev.theme, themeId] }));
      setThemeModalOpen(false);
      setThemeForm({ name: "", slug: "", imageUrl: "", imageDeleteUrl: "", isActive: true });
    } catch (err: any) { showToast(err.message, "error"); }
    finally { setSavingTheme(false); }
  }

  async function handleSaveCat(e: React.FormEvent) {
    e.preventDefault();
    setSavingCat(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(catForm)
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      const newCatData = await res.json();
      showToast("Category created!", "success");
      const createdCat = newCatData.category;
      const catId = createdCat.shortId ? `${createdCat.slug}-${createdCat.shortId}` : createdCat.slug;
      setCategories(prev => [...prev, createdCat]);
      setForm(prev => ({ ...prev, category: [...prev.category, catId] }));
      setCatModalOpen(false);
      setCatForm({ name: "", slug: "", icon: "", imageUrl: "", imageDeleteUrl: "", description: "", gradient: "from-gray-500 to-gray-700", count: 0, isActive: true });
    } catch (err: any) { showToast(err.message, "error"); }
    finally { setSavingCat(false); }
  }

  if (fetching) {
    return <div style={{ display: "flex", justifyContent: "center", padding: 60 }}><div className="admin-spinner" style={{ width: 36, height: 36 }} /></div>;
  }

  return (
    <div className="admin-animate-in" style={{ maxWidth: 720, margin: "0 auto" }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 24 }}>Edit {form.title || "Service"}</h2>

      <form onSubmit={handleSubmit}>
        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Basic Info</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ gridColumn: "1 / -1" }}><label className="admin-label">Title *</label><input className="admin-input" value={form.title} onChange={e => updateField("title", e.target.value)} required /></div>
            <div style={{ gridColumn: "1 / -1" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <label className="admin-label" style={{ marginBottom: 0 }}>Categories *</label>
                <button type="button" className="admin-btn admin-btn-sm admin-btn-secondary" style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => setCatModalOpen(true)}><MdAdd size={14} /> New Category</button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {categories.map(c => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => toggleArrayField("category", c.shortId ? `${c.slug}-${c.shortId}` : c.slug)}
                    className={`admin-btn admin-btn-sm ${form.category.includes(c.shortId ? `${c.slug}-${c.shortId}` : c.slug) ? "admin-btn-primary" : "admin-btn-secondary"}`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ gridColumn: "1 / -1" }}><label className="admin-label">Description *</label><textarea className="admin-textarea" value={form.description} onChange={e => updateField("description", e.target.value)} required rows={3} /></div>
          </div>
        </div>

        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Pricing & Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div><label className="admin-label">Actual Price (₹) *</label><input className="admin-input" type="number" value={form.priceActual} onChange={e => updateField("priceActual", e.target.value)} required /></div>
            <div><label className="admin-label">Discounted Price (₹) *</label><input className="admin-input" type="number" value={form.priceDiscounted} onChange={e => updateField("priceDiscounted", e.target.value)} required /></div>
            <div><label className="admin-label">Location</label><input className="admin-input" value={form.location} onChange={e => updateField("location", e.target.value)} /></div>
            <div style={{ display: "none" }}><label className="admin-label">Duration *</label><input className="admin-input" value={form.duration} onChange={e => updateField("duration", e.target.value)} required /></div>
            <div style={{ gridColumn: "1 / -1" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <label className="admin-label" style={{ marginBottom: 0 }}>Kids Theme Tags</label>
                <button type="button" className="admin-btn admin-btn-sm admin-btn-secondary" style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => setThemeModalOpen(true)}><MdAdd size={14} /> New Theme</button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {kidsThemes.map(t => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => toggleArrayField("theme", t.shortId ? `${t.slug}-${t.shortId}` : t.slug)}
                    className={`admin-btn admin-btn-sm ${form.theme.includes(t.shortId ? `${t.slug}-${t.shortId}` : t.slug) ? "admin-btn-primary" : "admin-btn-secondary"}`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Images</h3>
          <MultiImageUpload 
            images={form.images} 
            onChange={updateImages} 
            maxImages={7}
          />
        </div>

        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Features</h3>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <input className="admin-input" value={featureInput} onChange={e => setFeatureInput(e.target.value)} placeholder="Add a feature..." onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addFeature(); } }} />
            <button type="button" className="admin-btn admin-btn-secondary" onClick={addFeature}>Add</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {form.features.map((f, i) => (
              <span key={i} className="admin-badge admin-badge-info" style={{ cursor: "pointer", padding: "5px 10px" }} onClick={() => removeFeature(i)}>{f} ✕</span>
            ))}
          </div>
        </div>

        <div className="admin-card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "var(--admin-accent)" }}>Options</h3>
          <div style={{ display: "flex", gap: 24 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14 }}>
              <button type="button" className={`admin-toggle ${form.isActive ? "active" : ""}`} onClick={() => updateField("isActive", !form.isActive)} /> Active
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14 }}>
              <button type="button" className={`admin-toggle ${form.isFeatured ? "active" : ""}`} onClick={() => updateField("isFeatured", !form.isFeatured)} /> Featured
            </label>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={() => router.back()}>Cancel</button>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={loading}>
            {loading ? <><span className="admin-spinner" /> Saving...</> : "Save Changes"}
          </button>
        </div>
      </form>

      <Modal isOpen={themeModalOpen} onClose={() => setThemeModalOpen(false)} title="New Kids Theme" footer={
        <><button type="button" className="admin-btn admin-btn-secondary" onClick={() => setThemeModalOpen(false)}>Cancel</button>
        <button type="button" className="admin-btn admin-btn-primary" onClick={handleSaveTheme} disabled={savingTheme}>{savingTheme ? "Saving..." : "Save"}</button></>
      }>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div><label className="admin-label">Name *</label><input className="admin-input" value={themeForm.name} onChange={e => setThemeForm(p => ({ ...p, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") }))} required /></div>
          <ImageUpload uploadType="kids-theme" value={themeForm.imageUrl} deleteUrl={themeForm.imageDeleteUrl} onChange={(url, deleteUrl) => setThemeForm(p => ({ ...p, imageUrl: url, imageDeleteUrl: deleteUrl || "" }))} />
        </div>
      </Modal>

      <Modal isOpen={catModalOpen} onClose={() => setCatModalOpen(false)} title="New Category" footer={
        <><button type="button" className="admin-btn admin-btn-secondary" onClick={() => setCatModalOpen(false)}>Cancel</button>
        <button type="button" className="admin-btn admin-btn-primary" onClick={handleSaveCat} disabled={savingCat}>{savingCat ? "Saving..." : "Save"}</button></>
      }>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div><label className="admin-label">Name *</label><input className="admin-input" value={catForm.name} onChange={e => setCatForm(p => ({ ...p, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") }))} required /></div>
          <div><label className="admin-label">Icon (emoji)</label><input className="admin-input" value={catForm.icon} onChange={e => setCatForm(p => ({ ...p, icon: e.target.value }))} placeholder="🎂" /></div>
          <ImageUpload value={catForm.imageUrl} deleteUrl={catForm.imageDeleteUrl} onChange={(url, deleteUrl) => setCatForm(p => ({ ...p, imageUrl: url, imageDeleteUrl: deleteUrl || "" }))} />
          <div><label className="admin-label">Description</label><textarea className="admin-textarea" value={catForm.description} onChange={e => setCatForm(p => ({ ...p, description: e.target.value }))} rows={2} /></div>
        </div>
      </Modal>
    </div>
  );
}
