"use client";

import { ChangeEvent, DragEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  MdAutoAwesome,
  MdCheckCircle,
  MdClose,
  MdCloudUpload,
  MdDelete,
  MdEdit,
  MdFilterList,
  MdImage,
  MdKeyboardArrowDown,
  MdKeyboardArrowUp,
  MdOpenInNew,
  MdPlayArrow,
  MdRefresh,
  MdSave,
  MdSearch,
  MdTune,
  MdUploadFile,
  MdWarning,
  MdZoomIn,
  MdAdd,
  MdBlock,
  MdDeleteForever,
} from "react-icons/md";
import { useToast } from "@/components/admin/toast";
import CreatableMultiSelect, { type CreatableOption } from "@/components/admin/creatable-multi-select";
import {
  bulkDeleteImagePipelineItems,
  createAdminCategory,
  createAdminKidsTheme,
  createAdminService,
  createImagePipelineItem,
  deleteImagePipelineItem,
  getImagePipeline,
  updateImagePipelineItem,
  uploadAdminImage,
} from "@/lib/admin-api";
import { prepareImageForUpload } from "@/lib/prepare-image-upload";

type PipelineStatus = "PENDING" | "UPLOADED" | "GEMINI_DONE" | "COMPLETED" | "REJECTED";
type Filter = "ALL" | PipelineStatus;

interface CategoryOption {
  name: string;
  icon?: string;
}

interface KidsThemeOption {
  name: string;
  icon?: string;
  imageUrl?: string;
}

interface PipelineItem {
  id: string;
  _id?: string;
  fileName: string;
  status: PipelineStatus;
  imageUrl?: string;
  previewUrl?: string;
  imageDeleteUrl?: string;
  categories: string[];
  kidsThemes: string[];
  priceActual: string;
  priceDiscounted: string;
  location?: string;
  duration?: string;
  gemini?: { title: string; description: string; features: string[] };
  serviceId?: string;
  updatedAt?: string;
  createdAt?: string;
  error?: string;
}

const statusLabels: Record<PipelineStatus, string> = {
  PENDING: "Pending",
  UPLOADED: "Uploaded",
  GEMINI_DONE: "AI Ready",
  COMPLETED: "Live Service",
  REJECTED: "Rejected",
};

const statusColors: Record<PipelineStatus, string> = {
  PENDING: "var(--admin-warning)",
  UPLOADED: "var(--admin-info)",
  GEMINI_DONE: "var(--admin-accent)",
  COMPLETED: "var(--admin-success)",
  REJECTED: "var(--admin-danger)",
};

function formatPrice(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toLocaleString("en-IN")}` : "—";
}

/* ── Image Lightbox ──────────────────────────────────────────── */
function ImageLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0,0,0,0.88)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        cursor: "zoom-out",
        backdropFilter: "blur(6px)",
      }}
    >
      <button
        onClick={onClose}
        aria-label="Close image"
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          width: 44,
          height: 44,
          borderRadius: "50%",
          border: "none",
          background: "rgba(255,255,255,0.18)",
          color: "#fff",
          display: "grid",
          placeItems: "center",
          cursor: "pointer",
          zIndex: 10000,
        }}
      >
        <MdClose size={24} />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: "94vw",
          maxHeight: "88vh",
          borderRadius: 14,
          objectFit: "contain",
          cursor: "default",
          boxShadow: "0 12px 48px rgba(0,0,0,0.7)",
        }}
      />
    </div>
  );
}

/* ── Inline In-Place Item Editor (Zero Side-Sliding!) ─────────── */
function InlineItemEditor({
  item,
  categorySelectOptions,
  kidsThemeSelectOptions,
  isKidsService,
  onSave,
  onApprove,
  onPublish,
  onDelete,
  onCollapse,
  onCreateCategory,
  onCreateKidsTheme,
  onGenerateAi,
  isPublishing,
}: {
  item: PipelineItem;
  categorySelectOptions: CreatableOption[];
  kidsThemeSelectOptions: CreatableOption[];
  isKidsService: boolean;
  onSave: (id: string, updates: Partial<PipelineItem>) => Promise<void>;
  onApprove: (item: PipelineItem) => Promise<void>;
  onPublish: (item: PipelineItem) => Promise<void>;
  onDelete: (item: PipelineItem) => Promise<void>;
  onCollapse: () => void;
  onCreateCategory: (name: string) => Promise<CreatableOption | null>;
  onCreateKidsTheme: (name: string) => Promise<CreatableOption | null>;
  onGenerateAi: (input: {
    item: PipelineItem;
    categories: string[];
    kidsThemes: string[];
    current: PipelineItem["gemini"];
  }) => Promise<NonNullable<PipelineItem["gemini"]>>;
  isPublishing: boolean;
}) {
  const { showToast } = useToast();
  const [title, setTitle] = useState(
    item.gemini?.title || item.fileName.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ")
  );
  const [description, setDescription] = useState(item.gemini?.description || "");
  const [features, setFeatures] = useState<string[]>(
    item.gemini?.features && item.gemini.features.length > 0
      ? item.gemini.features
      : ["Professional setup & dismantling", "Theme balloon arch & backdrop", "Memorable celebration experience"]
  );
  const [newFeatureText, setNewFeatureText] = useState("");
  const [categories, setCategories] = useState<string[]>(item.categories || ["Birthday"]);
  const [kidsThemes, setKidsThemes] = useState<string[]>(item.kidsThemes || []);
  const [priceActual, setPriceActual] = useState(item.priceActual || "7000");
  const [priceDiscounted, setPriceDiscounted] = useState(item.priceDiscounted || "6000");
  const [location, setLocation] = useState(item.location || "Kolkata");
  const [duration, setDuration] = useState(item.duration || "3-4 hours");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  function handleFeatureChange(idx: number, val: string) {
    const next = [...features];
    next[idx] = val;
    setFeatures(next);
  }

  function handleRemoveFeature(idx: number) {
    setFeatures(features.filter((_, i) => i !== idx));
  }

  function handleAddFeature() {
    const val = newFeatureText.trim();
    if (!val) return;
    setFeatures([...features, val]);
    setNewFeatureText("");
  }

  async function handleSaveClick() {
    setIsSaving(true);
    try {
      const cleanFeatures = features.map((f) => f.trim()).filter(Boolean);
      await onSave(item.id, {
        gemini: {
          title: title.trim(),
          description: description.trim(),
          features: cleanFeatures,
        },
        categories,
        kidsThemes,
        priceActual,
        priceDiscounted,
        location,
        duration,
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleGenerateClick() {
    setIsGenerating(true);
    try {
      const generated = await onGenerateAi({
        item,
        categories,
        kidsThemes,
        current: { title, description, features },
      });
      setTitle(generated.title);
      setDescription(generated.description);
      setFeatures(generated.features);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Failed to generate AI content", "error");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleApproveClick() {
    const cleanFeatures = features.map((f) => f.trim()).filter(Boolean);
    const updated: PipelineItem = {
      ...item,
      gemini: {
        title: title.trim(),
        description: description.trim(),
        features: cleanFeatures,
      },
      categories,
      kidsThemes,
      priceActual,
      priceDiscounted,
      location,
      duration,
    };
    await onApprove(updated);
  }

  async function handleDeleteClick() {
    if (confirm(`Permanently delete "${item.fileName}" from the database?`)) {
      setIsDeleting(true);
      try {
        await onDelete(item);
      } finally {
        setIsDeleting(false);
      }
    }
  }

  return (
    <div
      style={{
        marginTop: 14,
        paddingTop: 16,
        borderTop: "1px solid var(--admin-border)",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        animation: "adminFadeIn 0.2s ease",
      }}
    >
      {/* AI Content Section */}
      <div
        style={{
          border: "1px solid var(--admin-border)",
          borderRadius: 12,
          padding: 14,
          background: "var(--admin-surface)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <MdAutoAwesome size={16} color="var(--admin-accent)" />
            <span style={{ fontSize: 12, fontWeight: 750, color: "var(--admin-text)" }}>
              AI Generated Details (Gemini)
            </span>
          </div>
          <span style={{ fontSize: 10, color: "var(--admin-accent)", fontWeight: 600 }}>Synced to DB</span>
        </div>
        <button
          type="button"
          onClick={handleGenerateClick}
          disabled={isGenerating || !item.imageUrl || (item.status !== "UPLOADED" && item.status !== "GEMINI_DONE")}
          className="admin-btn admin-btn-secondary admin-btn-sm"
          style={{ marginBottom: 12, minHeight: 34 }}
        >
          {isGenerating ? <span className="admin-spinner" style={{ width: 14, height: 14 }} /> : <MdAutoAwesome size={16} />}
          {title || description ? "Rewrite with AI" : "Write with AI"}
        </button>

        {/* Title */}
        <div style={{ marginBottom: 10 }}>
          <label style={{ display: "block", fontSize: 11, fontWeight: 650, color: "var(--admin-text-muted)", marginBottom: 4 }}>
            Service Title
          </label>
          <input
            className="admin-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Service title..."
            style={{ width: "100%", fontSize: 13, fontWeight: 600, padding: "8px 10px" }}
          />
        </div>

        {/* Description */}
        <div style={{ marginBottom: 10 }}>
          <label style={{ display: "block", fontSize: 11, fontWeight: 650, color: "var(--admin-text-muted)", marginBottom: 4 }}>
            Service Description
          </label>
          <textarea
            className="admin-input"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Engaging copy about this decoration..."
            style={{ width: "100%", fontSize: 12, lineHeight: 1.5, padding: "8px 10px", resize: "vertical" }}
          />
        </div>

        {/* Features list */}
        <div>
          <label style={{ display: "block", fontSize: 11, fontWeight: 650, color: "var(--admin-text-muted)", marginBottom: 6 }}>
            Highlights & Inclusions ({features.length})
          </label>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {features.map((feat, idx) => (
              <div key={idx} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 11, color: "var(--admin-accent)", fontWeight: 700, width: 16 }}>
                  {idx + 1}
                </span>
                <input
                  className="admin-input"
                  value={feat}
                  onChange={(e) => handleFeatureChange(idx, e.target.value)}
                  style={{ flex: 1, fontSize: 12, padding: "6px 8px" }}
                />
                <button
                  type="button"
                  onClick={() => handleRemoveFeature(idx)}
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  style={{ padding: 4, minHeight: 28, color: "var(--admin-text-muted)" }}
                  title="Remove inclusion"
                >
                  <MdClose size={15} />
                </button>
              </div>
            ))}

            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
              <input
                className="admin-input"
                placeholder="Add another highlight..."
                value={newFeatureText}
                onChange={(e) => setNewFeatureText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddFeature();
                  }
                }}
                style={{ flex: 1, fontSize: 12, padding: "6px 8px" }}
              />
              <button
                type="button"
                onClick={handleAddFeature}
                className="admin-btn admin-btn-secondary admin-btn-sm"
                style={{ fontSize: 12, minHeight: 32 }}
              >
                <MdAdd size={16} /> Add
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Categories & Themes */}
      <div
        style={{
          border: "1px solid var(--admin-border)",
          borderRadius: 12,
          padding: 14,
          background: "var(--admin-surface)",
        }}
      >
        <div style={{ marginBottom: 10 }}>
          <label style={{ display: "block", fontSize: 11, fontWeight: 650, color: "var(--admin-text-muted)", marginBottom: 4 }}>
            Categories
          </label>
          <CreatableMultiSelect
            options={categorySelectOptions}
            value={categories}
            onChange={setCategories}
            placeholder="Select categories..."
            emptyLabel="No categories found"
            onCreate={onCreateCategory}
          />
        </div>

        {isKidsService && (
          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 650, color: "var(--admin-text-muted)", marginBottom: 4 }}>
              Kids Themes
            </label>
            <CreatableMultiSelect
              options={kidsThemeSelectOptions}
              value={kidsThemes}
              onChange={setKidsThemes}
              placeholder="Select themes..."
              emptyLabel="No themes found"
              onCreate={onCreateKidsTheme}
            />
          </div>
        )}
      </div>

      {/* Pricing & Logistics */}
      <div
        style={{
          border: "1px solid var(--admin-border)",
          borderRadius: 12,
          padding: 14,
          background: "var(--admin-surface)",
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" style={{ marginBottom: 10 }}>
          <label style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
            Actual Price (₹)
            <input
              className="admin-input"
              type="number"
              min="0"
              value={priceActual}
              onChange={(e) => setPriceActual(e.target.value)}
              style={{ width: "100%", marginTop: 3, fontSize: 12, padding: "7px 8px" }}
            />
          </label>
          <label style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
            Discounted Price (₹)
            <input
              className="admin-input"
              type="number"
              min="0"
              value={priceDiscounted}
              onChange={(e) => setPriceDiscounted(e.target.value)}
              style={{ width: "100%", marginTop: 3, fontSize: 12, padding: "7px 8px" }}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
            Location
            <input
              className="admin-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              style={{ width: "100%", marginTop: 3, fontSize: 12, padding: "7px 8px" }}
            />
          </label>
          <label style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
            Setup Duration
            <input
              className="admin-input"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              style={{ width: "100%", marginTop: 3, fontSize: 12, padding: "7px 8px" }}
            />
          </label>
        </div>
      </div>

      {/* Action Buttons Row */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={handleSaveClick}
          disabled={isSaving}
          className="admin-btn admin-btn-secondary admin-btn-sm"
          style={{ flex: "1 1 120px", minHeight: 38 }}
        >
          {isSaving ? <span className="admin-spinner" style={{ width: 14, height: 14 }} /> : <MdSave size={16} />}
          Save to DB
        </button>

        {item.status === "COMPLETED" && item.serviceId ? (
          <Link
            href={`/admin/services/${item.serviceId}/edit`}
            className="admin-btn admin-btn-primary admin-btn-sm"
            style={{ flex: "1.2 1 140px", textDecoration: "none", minHeight: 38, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
          >
            <MdOpenInNew size={16} /> Open in Services
          </Link>
        ) : (
          <>
          {item.status === "GEMINI_DONE" && (
            <button
              type="button"
              onClick={() => void onPublish({ ...item, gemini: { title: title.trim(), description: description.trim(), features: features.map((f) => f.trim()).filter(Boolean) }, categories, kidsThemes, priceActual, priceDiscounted, location, duration })}
              disabled={isPublishing}
              className="admin-btn admin-btn-primary admin-btn-sm"
              style={{ flex: "1.4 1 150px", minHeight: 38, fontWeight: 700 }}
            >
              {isPublishing ? <span className="admin-spinner" style={{ width: 14, height: 14 }} /> : <MdCheckCircle size={16} />}
              Publish Live
            </button>
          )}
          <button
            type="button"
            onClick={handleApproveClick}
            disabled={isPublishing || item.status === "PENDING"}
            className="admin-btn admin-btn-secondary admin-btn-sm"
            style={{ flex: "1.4 1 150px", minHeight: 38, fontWeight: 700 }}
          >
            <MdCheckCircle size={16} />
            Approve AI Content
          </button>
          </>
        )}

        <button
          type="button"
          onClick={handleDeleteClick}
          disabled={isDeleting}
          className="admin-btn admin-btn-ghost admin-btn-sm"
          style={{ color: "var(--admin-danger)", minHeight: 38, padding: "6px 12px" }}
          title="Delete from database permanently"
        >
          {isDeleting ? <span className="admin-spinner" style={{ width: 14, height: 14 }} /> : <MdDelete size={17} />}
          Delete
        </button>

        <button
          type="button"
          onClick={onCollapse}
          className="admin-btn admin-btn-ghost admin-btn-sm"
          style={{ minHeight: 38, padding: "6px 10px", marginLeft: "auto" }}
        >
          <MdKeyboardArrowUp size={18} /> Collapse
        </button>
      </div>
    </div>
  );
}

/* ── Main Page ───────────────────────────────────────────────── */
export default function ImagePipelinePage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();
  const [items, setItems] = useState<PipelineItem[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<CategoryOption[]>([]);
  const [kidsThemeOptions, setKidsThemeOptions] = useState<KidsThemeOption[]>([]);
  const [bulkCategories, setBulkCategories] = useState<string[]>(["Birthday"]);
  const [bulkKidsThemes, setBulkKidsThemes] = useState<string[]>([]);
  const [isKidsService, setIsKidsService] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("GEMINI_DONE");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [serverCounts, setServerCounts] = useState<Record<string, number>>({ ALL: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [deletingRecords, setDeletingRecords] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [zoomedSrc, setZoomedSrc] = useState<string | null>(null);
  const pipelineRequestRef = useRef<AbortController | null>(null);

  const loadPipeline = useCallback(
    async (nextOffset = offset, nextFilter = filter, nextSearch = search) => {
      pipelineRequestRef.current?.abort();
      const requestController = new AbortController();
      pipelineRequestRef.current = requestController;
      setIsLoading(true);
      let timedOut = false;
      const timeout = window.setTimeout(() => {
        timedOut = true;
        requestController.abort();
      }, 30_000);
      try {
        const data = await getImagePipeline({
          status: nextFilter,
          offset: nextOffset,
          search: nextSearch,
        }, requestController.signal);
        if (data.categories) setCategoryOptions(data.categories);
        if (data.kidsThemes) setKidsThemeOptions(data.kidsThemes);
        if (data.counts) setServerCounts(data.counts);
        setTotal(data.total);
        setHasMore(data.hasMore);
        setItems(
          (data.items || []).map((item) => ({
            id: String(item.id || item._id || item.fileName),
            _id: String(item._id || item.id),
            fileName: String(item.fileName),
            status: item.status as PipelineStatus,
            imageUrl: typeof item.imageUrl === "string" ? item.imageUrl : undefined,
            previewUrl: typeof item.previewUrl === "string" ? item.previewUrl : undefined,
            imageDeleteUrl: typeof item.imageDeleteUrl === "string" ? item.imageDeleteUrl : undefined,
            gemini: item.gemini as PipelineItem["gemini"],
            serviceId: typeof item.serviceId === "string" ? item.serviceId : undefined,
            categories: Array.isArray(item.categories) && item.categories.length > 0 ? (item.categories as string[]) : ["Birthday"],
            kidsThemes: Array.isArray(item.kidsThemes) ? (item.kidsThemes as string[]) : [],
            priceActual: String(item.priceActual || "7000"),
            priceDiscounted: String(item.priceDiscounted || "6000"),
            location: typeof item.location === "string" ? item.location : "Kolkata",
            duration: typeof item.duration === "string" ? item.duration : "3-4 hours",
            updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : undefined,
          }))
        );
      } catch (error) {
        if (timedOut) {
          showToast("Pipeline request timed out. Check your connection and try again.", "error");
        } else if (!(error instanceof Error && error.name === "AbortError")) {
          showToast(error instanceof Error ? error.message : "Failed to load pipeline from DB", "error");
        }
      } finally {
        window.clearTimeout(timeout);
        if (pipelineRequestRef.current === requestController) {
          pipelineRequestRef.current = null;
          setIsLoading(false);
        }
      }
    },
    [filter, offset, search, showToast]
  );

  useEffect(() => {
    void loadPipeline();
    return () => {
      pipelineRequestRef.current?.abort();
    };
  }, [loadPipeline]);

  const counts = useMemo(() => {
    return {
      ALL: serverCounts.ALL || total,
      PENDING: serverCounts.PENDING || 0,
      UPLOADED: serverCounts.UPLOADED || 0,
      GEMINI_DONE: serverCounts.GEMINI_DONE || 0,
      COMPLETED: serverCounts.COMPLETED || 0,
      REJECTED: serverCounts.REJECTED || 0,
    };
  }, [serverCounts, total]);

  const filterOptions: Array<{ value: Filter; label: string; count: number }> = [
    { value: "ALL", label: "All", count: counts.ALL },
    { value: "GEMINI_DONE", label: "AI Ready", count: counts.GEMINI_DONE },
    { value: "UPLOADED", label: "Uploaded", count: counts.UPLOADED },
    { value: "PENDING", label: "Pending", count: counts.PENDING },
    { value: "COMPLETED", label: "Live Service", count: counts.COMPLETED },
    { value: "REJECTED", label: "Rejected", count: counts.REJECTED },
  ];

  function changeFilter(nextFilter: Filter) {
    setFilter(nextFilter);
    setOffset(0);
  }

  function loadNextBatch() {
    if (!hasMore) return;
    setOffset(offset + 15);
  }

  function loadPreviousBatch() {
    setOffset(Math.max(0, offset - 15));
  }

  const categorySelectOptions: CreatableOption[] = categoryOptions.map((option) => ({
    label: option.name,
    value: option.name,
    icon: option.icon,
  }));
  const kidsThemeSelectOptions: CreatableOption[] = kidsThemeOptions.map((option) => ({
    label: option.name,
    value: option.name,
    icon: option.icon || "🎈",
  }));

  async function createCategory(name: string) {
    try {
      const data = await createAdminCategory(name);
      setCategoryOptions((current) => [...current, { name: data.category.name, icon: data.category.icon }]);
      showToast(`Category "${name}" created in database`, "success");
      return { label: data.category.name, value: data.category.name, icon: data.category.icon };
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not create category", "error");
      return null;
    }
  }

  async function createKidsTheme(name: string) {
    try {
      const data = await createAdminKidsTheme(name);
      setKidsThemeOptions((current) => [...current, { name: data.theme.name, icon: data.theme.icon || "🎈" }]);
      showToast(`Kids theme "${name}" created in database`, "success");
      return { label: data.theme.name, value: data.theme.name, icon: data.theme.icon || "🎈" };
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not create kids theme", "error");
      return null;
    }
  }

  function toggleSelection(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((val) => val !== id) : [...current, id]));
  }

  function toggleExpand(id: string) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  // Upload photos directly to DB collection
  async function uploadFiles(files: FileList | File[]) {
    const selectedFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (!selectedFiles.length) {
      showToast("Choose image files to upload", "error");
      return;
    }
    setUploadingCount(selectedFiles.length);
    let uploaded = 0;
    for (const file of selectedFiles) {
      try {
        const uploadFile = await prepareImageForUpload(file);
        const formData = new FormData();
        formData.append("image", uploadFile);
        const data = await uploadAdminImage(formData);

        // Save directly to MongoDB ImagePipeline
        const res = await createImagePipelineItem({
          fileName: file.name,
          status: "UPLOADED",
          imageUrl: data.url,
          previewUrl: data.thumb || data.url,
          imageDeleteUrl: data.deleteUrl || "",
          categories: bulkCategories,
          kidsThemes: isKidsService ? bulkKidsThemes : [],
          priceActual: 7000,
          priceDiscounted: 6000,
          location: "Kolkata",
          duration: "3-4 hours",
        });

        if (res.item) {
          const newItem: PipelineItem = {
            id: String(res.item.id || res.item._id || file.name),
            _id: String(res.item._id || res.item.id),
            fileName: file.name,
            status: "UPLOADED",
            imageUrl: data.url,
            previewUrl: data.thumb || data.url,
            imageDeleteUrl: data.deleteUrl || "",
            categories: bulkCategories,
            kidsThemes: isKidsService ? bulkKidsThemes : [],
            priceActual: "7000",
            priceDiscounted: "6000",
            location: "Kolkata",
            duration: "3-4 hours",
          };
          setItems((current) => [newItem, ...current]);
        }
        uploaded += 1;
      } catch (error) {
        showToast(error instanceof Error ? error.message : `Could not upload ${file.name}`, "error");
      } finally {
        setUploadingCount((current) => Math.max(0, current - 1));
      }
    }
    if (uploaded) {
      showToast(`${uploaded} image${uploaded === 1 ? "" : "s"} synced to database`, "success");
      void loadPipeline();
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) uploadFiles(event.target.files);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files) uploadFiles(event.dataTransfer.files);
  }

  // Save manual modifications directly to DB
  async function handleSaveItem(id: string, updates: Partial<PipelineItem>) {
    const target = items.find((i) => i.id === id);
    if (!target) return;

    try {
      await updateImagePipelineItem({
        id: target._id || target.id,
        fileName: target.fileName,
        status: updates.status,
        gemini: updates.gemini,
        categories: updates.categories,
        kidsThemes: updates.kidsThemes,
        priceActual: updates.priceActual,
        priceDiscounted: updates.priceDiscounted,
        location: updates.location,
        duration: updates.duration,
      });

      setItems((current) => current.map((i) => (i.id === id ? { ...i, ...updates } : i)));
      showToast("Changes synced to database successfully", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Failed to update database", "error");
    }

  }

  async function handleApproveAiContent(item: PipelineItem) {
    await handleSaveItem(item.id, {
      status: "GEMINI_DONE",
      gemini: item.gemini,
      categories: item.categories,
      kidsThemes: item.kidsThemes,
      priceActual: item.priceActual,
      priceDiscounted: item.priceDiscounted,
      location: item.location,
      duration: item.duration,
    });
    showToast("AI content approved and saved. Ready to publish.", "success");
  }

  async function handleGenerateAi({
    item,
    categories,
    kidsThemes,
    current,
  }: {
    item: PipelineItem;
    categories: string[];
    kidsThemes: string[];
    current: PipelineItem["gemini"];
  }) {
    const response = await fetch("/api/admin/ai-content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageUrl: item.imageUrl,
        categories,
        kidsThemes,
        current,
        rewrite: Boolean(current?.title || current?.description),
      }),
    });
    const data = await response.json();
    if (!response.ok || !data.gemini) {
      throw new Error(data.error || "Failed to generate AI content");
    }

    await updateImagePipelineItem({
      id: item._id || item.id,
      fileName: item.fileName,
      gemini: data.gemini,
      categories,
      kidsThemes,
      status: "GEMINI_DONE",
    });
    setItems((items) =>
      items.map((value) =>
        value.id === item.id ? { ...value, gemini: data.gemini, categories, kidsThemes, status: "GEMINI_DONE" } : value
      )
    );
    showToast("AI content generated and saved", "success");
    return data.gemini as NonNullable<PipelineItem["gemini"]>;
  }

  // Publish a reviewed AI item as a live service.
  async function handlePublishService(item: PipelineItem) {
    window.alert("Publishing will create a live service visible on the website.");
    if (!window.confirm(
      `Publish "${item.gemini?.title || item.fileName}" as a live service? This will make it visible on the website.`
    )) {
      return;
    }

    if (!item.imageUrl || !item.categories.length) {
      showToast("Photo and category are required to publish", "error");
      return;
    }
    setPublishingId(item.id);
    try {
      const payload = {
        title: item.gemini?.title || item.fileName.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
        description: item.gemini?.description || "A beautiful PartyFly decoration setup for your celebration.",
        features:
          item.gemini?.features && item.gemini.features.length > 0
            ? item.gemini.features
            : ["Professional setup", "Beautiful event backdrop", "Memorable celebration experience"],
        category: item.categories,
        theme: item.kidsThemes,
        priceActual: Number(item.priceActual),
        priceDiscounted: Number(item.priceDiscounted),
        imageUrl: item.imageUrl,
        imageDeleteUrl: item.imageDeleteUrl || "",
        images: [{ url: item.imageUrl, deleteUrl: item.imageDeleteUrl || "" }],
        location: item.location || "Kolkata",
        duration: item.duration || "3-4 hours",
        isActive: true,
      };

      const res = await createAdminService(payload);
      const newServiceId = res.service?._id;

      // Update status & serviceId in ImagePipeline MongoDB collection
      await updateImagePipelineItem({
        id: item._id || item.id,
        fileName: item.fileName,
        status: "COMPLETED",
        serviceId: newServiceId,
        gemini: item.gemini,
      });

      setItems((current) =>
        current.map((val) => (val.id === item.id ? { ...val, status: "COMPLETED", serviceId: newServiceId } : val))
      );
      showToast("Service published live & saved to database!", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Failed to publish service", "error");
    } finally {
      setPublishingId(null);
    }
  }

  // Delete directly from database
  async function handleDeleteItem(item: PipelineItem) {
    try {
      const result = await deleteImagePipelineItem({
        id: item._id || item.id,
        fileName: item.fileName,
      });
      if (result.deletedCount !== 1) {
        throw new Error("The item was not deleted from the database. Please refresh and try again.");
      }
      setItems((current) => current.filter((i) => i.id !== item.id));
      setSelectedIds((current) => current.filter((id) => id !== item.id));
      if (expandedId === item.id) setExpandedId(null);
      setTotal((prev) => Math.max(0, prev - 1));
      showToast(`"${item.fileName}" deleted from database`, "success");
      void loadPipeline(offset, filter, search);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Failed to delete item from database", "error");
    }
  }

  // Bulk delete selected items from database
  async function handleBulkDelete() {
    if (!selectedIds.length || deletingRecords) return;
    const count = selectedIds.length;
    if (confirm(`Permanently delete ${count} selected photos and records from the database?`)) {
      setDeletingRecords(true);
      try {
        const itemIds = items
          .filter((i) => selectedIds.includes(i.id))
          .map((i) => i._id || i.id);

        const result = await bulkDeleteImagePipelineItems(itemIds);
        if (!result.deletedCount || result.deletedCount !== itemIds.length) {
          throw new Error(
            `${result.deletedCount || 0} of ${itemIds.length} selected records were deleted. Refresh and review the list.`
          );
        }
        setItems((current) => current.filter((i) => !selectedIds.includes(i.id)));
        setTotal((prev) => Math.max(0, prev - count));
        setSelectedIds([]);
        showToast(`${count} records deleted from database`, "success");
        void loadPipeline(offset, filter, search);
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Failed to bulk delete from database", "error");
      } finally {
        setDeletingRecords(false);
      }
    }
  }

  // Bulk apply categories to selected items
  async function applyCategoriesToSelection() {
    if (!selectedIds.length || !bulkCategories.length) {
      showToast("Select photos and categories first", "error");
      return;
    }
    try {
      for (const id of selectedIds) {
        const target = items.find((i) => i.id === id);
        if (target) {
          void updateImagePipelineItem({
            id: target._id || target.id,
            fileName: target.fileName,
            categories: bulkCategories,
            kidsThemes: isKidsService ? bulkKidsThemes : [],
          });
        }
      }
      setItems((current) =>
        current.map((item) =>
          selectedIds.includes(item.id)
            ? { ...item, categories: bulkCategories, kidsThemes: isKidsService ? bulkKidsThemes : [] }
            : item
        )
      );
      showToast(`Updated ${selectedIds.length} items in database`, "success");
    } catch {
      showToast("Could not bulk update categories", "error");
    }
  }

  return (
    <div className="admin-animate-in w-full max-w-[1400px] mx-auto px-1 sm:px-2 pb-12 sm:pb-16">
      {/* ── Zoom Lightbox ──────────────────────────────────── */}
      {zoomedSrc && <ImageLightbox src={zoomedSrc} alt="Zoom" onClose={() => setZoomedSrc(null)} />}

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-4 sm:mb-[18px]">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span
              style={{
                display: "grid",
                placeItems: "center",
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "var(--admin-accent-soft)",
                color: "var(--admin-accent)",
              }}
            >
              <MdAutoAwesome size={20} />
            </span>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>AI Image Pipeline</h2>
          </div>
          <p style={{ fontSize: 12, color: "var(--admin-text-muted)", margin: 0 }}>
            All photos and AI generation are directly synced with MongoDB. View, edit in-place, or delete permanently.
          </p>
        </div>

        <button
          className="admin-btn admin-btn-secondary admin-btn-sm"
          onClick={() => void loadPipeline()}
          disabled={isLoading}
          style={{ minHeight: 38, alignSelf: "flex-start" }}
        >
          <MdRefresh size={17} /> Refresh
        </button>
      </div>

      {/* ── Mobile-Optimized Status Filters (Clean Wrap, No Sliding!) ── */}
      <div className="flex gap-2 overflow-x-auto pb-1 mb-4 sm:flex-wrap sm:overflow-visible">
        {filterOptions.map((opt) => {
          const isActive = filter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => changeFilter(opt.value)}
              className="shrink-0"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 20,
                border: isActive ? "1px solid var(--admin-accent)" : "1px solid var(--admin-border)",
                background: isActive ? "var(--admin-accent)" : "var(--admin-surface)",
                color: isActive ? "#ffffff" : "var(--admin-text)",
                fontSize: 12,
                fontWeight: isActive ? 750 : 500,
                cursor: "pointer",
                transition: "all 0.15s ease",
                minHeight: 34,
              }}
            >
              <span>{opt.label}</span>
              <span
                style={{
                  fontSize: 10,
                  padding: "1px 6px",
                  borderRadius: 10,
                  background: isActive ? "rgba(255,255,255,0.25)" : "var(--admin-surface-active)",
                  color: isActive ? "#ffffff" : "var(--admin-text-muted)",
                  fontWeight: 700,
                }}
              >
                {opt.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Upload & Defaults Box ───────────────────────────── */}
      <div className="admin-card p-3 sm:p-4 mb-4 sm:mb-[18px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {/* Dropzone */}
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`admin-upload-zone ${isDragging ? "dragover" : ""}`}
            style={{ minHeight: 140, display: "grid", placeItems: "center", padding: 16, cursor: "pointer", borderRadius: 12 }}
          >
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  display: "grid",
                  placeItems: "center",
                  margin: "0 auto 8px",
                  borderRadius: 10,
                  background: "var(--admin-accent-soft)",
                  color: "var(--admin-accent)",
                }}
              >
                <MdCloudUpload size={20} />
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2 }}>
                {uploadingCount ? `Syncing ${uploadingCount} photo${uploadingCount === 1 ? "" : "s"} to DB...` : "Tap to upload photos"}
              </div>
              <div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>Directly stored in database · JPG, PNG, WEBP</div>
            </div>
            <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleFileChange} style={{ display: "none" }} />
          </div>

          {/* Upload Defaults */}
          <div className="min-w-0" style={{ border: "1px solid var(--admin-border)", borderRadius: 12, padding: 12, background: "var(--admin-surface)" }}>
            <div style={{ fontSize: 11, fontWeight: 750, color: "var(--admin-text-muted)", marginBottom: 6 }}>
              Default Categories For Uploads
            </div>
            <div style={{ marginBottom: 10 }}>
              <CreatableMultiSelect
                options={categorySelectOptions}
                value={bulkCategories}
                onChange={setBulkCategories}
                placeholder="Select categories..."
                emptyLabel="No categories found"
                onCreate={createCategory}
              />
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
              <input type="checkbox" checked={isKidsService} onChange={(e) => setIsKidsService(e.target.checked)} />
              Kids theme configuration?
            </label>
            {isKidsService && (
              <div style={{ marginTop: 8 }}>
                <CreatableMultiSelect
                  options={kidsThemeSelectOptions}
                  value={bulkKidsThemes}
                  onChange={setBulkKidsThemes}
                  placeholder="Select kids themes..."
                  emptyLabel="No themes found"
                  onCreate={createKidsTheme}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Search Bar & Bulk Database Actions ──────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 mb-3.5">
        <div className="relative w-full sm:flex-1 sm:min-w-[240px]">
          <MdSearch
            size={18}
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--admin-text-muted)" }}
          />
          <input
            className="admin-input"
            placeholder="Search database photos, titles or copy..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void loadPipeline(0, filter, search);
            }}
            style={{ paddingLeft: 38, width: "100%", height: 40, fontSize: 13 }}
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                void loadPipeline(0, filter, "");
              }}
              style={{
                position: "absolute",
                right: 10,
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                color: "var(--admin-text-muted)",
                cursor: "pointer",
                padding: 4,
              }}
            >
              <MdClose size={16} />
            </button>
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--admin-accent)" }}>
              {selectedIds.length} selected
            </span>
            <button
              className="admin-btn admin-btn-secondary admin-btn-sm"
              onClick={applyCategoriesToSelection}
              style={{ minHeight: 36, fontSize: 12 }}
            >
              <MdTune size={14} /> Apply Defaults
            </button>
            <button
              className="admin-btn admin-btn-ghost admin-btn-sm"
              onClick={handleBulkDelete}
              disabled={deletingRecords}
              style={{ color: "var(--admin-danger)", minHeight: 36, fontSize: 12 }}
              title="Delete selected from database"
            >
              {deletingRecords ? <span className="admin-spinner" style={{ width: 14, height: 14 }} /> : <MdDeleteForever size={16} />}
              {deletingRecords ? "Deleting..." : "Delete from DB"}
            </button>
          </div>
        )}
      </div>

      {/* ── Processing Feed (Zero Side-Sliding!) ────────────── */}
      <div className="admin-card overflow-hidden">
        <div
          className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between p-3 sm:px-4"
          style={{ borderBottom: "1px solid var(--admin-border)" }}
        >
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 750, margin: 0 }}>Database Photo Queue</h3>
            <span style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
              {total} items in database · Tap any card to view and edit in-place
            </span>
          </div>
          <button
            className="admin-btn admin-btn-ghost admin-btn-sm"
            onClick={() =>
              setSelectedIds(items.length === selectedIds.length ? [] : items.map((item) => item.id))
            }
            style={{ fontSize: 11, minHeight: 30 }}
          >
            {items.length > 0 && items.every((i) => selectedIds.includes(i.id)) ? "Deselect all" : "Select all"}
          </button>
        </div>

        {isLoading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--admin-text-muted)" }}>
            <span className="admin-spinner" style={{ width: 22, height: 22, margin: "0 auto 8px" }} />
            <div style={{ fontSize: 13 }}>Syncing with MongoDB...</div>
          </div>
        ) : items.length === 0 ? (
          <div className="admin-empty" style={{ border: 0, padding: "40px 16px" }}>
            <div className="admin-empty-icon">
              <MdImage />
            </div>
            <p style={{ fontWeight: 650, margin: "0 0 3px 0" }}>No photos found in database</p>
            <p style={{ fontSize: 12, color: "var(--admin-text-muted)", margin: 0 }}>
              Upload decoration photos to add them to the queue.
            </p>
            <button
              className="admin-btn admin-btn-primary admin-btn-sm"
              onClick={() => inputRef.current?.click()}
              style={{ marginTop: 12 }}
            >
              <MdUploadFile /> Upload photos
            </button>
          </div>
        ) : (
          <div>
            {items.map((item) => {
              const isExpanded = expandedId === item.id;
              const isSelected = selectedIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  className="p-3.5 sm:p-4"
                  style={{
                    borderBottom: "1px solid var(--admin-border)",
                    background: isExpanded ? "var(--admin-surface-hover)" : "transparent",
                    transition: "background 0.15s ease",
                  }}
                >
                  {/* Card Header Row: Checkbox + Thumbnail + Info + Actions */}
                  <div className="flex gap-2.5 sm:gap-3 items-start min-w-0">
                    {/* Checkbox */}
                    <div style={{ display: "flex", alignItems: "center", paddingTop: 4 }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelection(item.id)}
                        aria-label={`Select ${item.fileName}`}
                        style={{ width: 17, height: 17, cursor: "pointer" }}
                      />
                    </div>

                    {/* Thumbnail with zoom */}
                    <div
                      onClick={() => {
                        if (item.previewUrl || item.imageUrl) {
                          setZoomedSrc(item.imageUrl || item.previewUrl || "");
                        }
                      }}
                      className="w-16 h-16 sm:w-[72px] sm:h-[72px] shrink-0"
                      style={{
                        borderRadius: 10,
                        overflow: "hidden",
                        background: "var(--admin-surface-active)",
                        display: "grid",
                        placeItems: "center",
                        cursor: (item.previewUrl || item.imageUrl) ? "zoom-in" : "default",
                        flexShrink: 0,
                        position: "relative",
                      }}
                    >
                      {(item.previewUrl || item.imageUrl) ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.previewUrl || item.imageUrl}
                            alt={item.fileName}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                          <div
                            style={{
                              position: "absolute",
                              bottom: 3,
                              right: 3,
                              background: "rgba(0,0,0,0.6)",
                              borderRadius: "50%",
                              padding: 3,
                              display: "grid",
                              placeItems: "center",
                            }}
                          >
                            <MdZoomIn size={14} color="#fff" />
                          </div>
                        </>
                      ) : (
                        <MdImage size={28} color="var(--admin-text-muted)" />
                      )}
                    </div>

                    {/* Main Information */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        onClick={() => toggleExpand(item.id)}
                        style={{
                          fontWeight: 750,
                          fontSize: 14,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          color: "var(--admin-text)",
                          marginBottom: 3,
                          cursor: "pointer",
                        }}
                      >
                        {item.gemini?.title || item.fileName}
                      </div>

                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--admin-text-muted)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          marginBottom: 6,
                        }}
                      >
                        {item.fileName}
                      </div>

                      {/* Badges Row */}
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span
                          className="admin-badge"
                          style={{
                            color: statusColors[item.status],
                            background: `${statusColors[item.status]}18`,
                            borderColor: `${statusColors[item.status]}40`,
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "2px 6px",
                          }}
                        >
                          {statusLabels[item.status]}
                        </span>

                        <span style={{ fontSize: 12, fontWeight: 750, color: "var(--admin-text)" }}>
                          {formatPrice(item.priceDiscounted)}
                        </span>

                        {item.gemini?.features && item.gemini.features.length > 0 && (
                          <span style={{ fontSize: 10, color: "var(--admin-accent)", fontWeight: 600 }}>
                            {item.gemini.features.length} inclusions
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Strip (Mobile Friendly, No Sliding Needed!) */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-2.5">
                    {/* Category preview chips */}
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap", flex: 1, minWidth: 100 }}>
                      {item.categories.slice(0, 2).map((c) => (
                        <span
                          key={c}
                          style={{
                            fontSize: 10,
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: "var(--admin-accent-soft)",
                            color: "var(--admin-accent)",
                            fontWeight: 600,
                          }}
                        >
                          {c}
                        </span>
                      ))}
                      {item.categories.length > 2 && (
                        <span style={{ fontSize: 10, color: "var(--admin-text-muted)" }}>
                          +{item.categories.length - 2}
                        </span>
                      )}
                    </div>

                    {/* Quick Button Group */}
                    <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => toggleExpand(item.id)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ fontSize: 11, minHeight: 38, padding: "5px 9px", flex: "1 1 auto" }}
                      >
                        {isExpanded ? <MdKeyboardArrowUp size={16} /> : <MdEdit size={13} />}
                        {isExpanded ? "Close" : "View & Edit"}
                      </button>

                      {item.status === "COMPLETED" && item.serviceId ? (
                        <Link
                          href={`/admin/services/${item.serviceId}/edit`}
                          className="admin-btn admin-btn-ghost admin-btn-sm"
                          style={{ textDecoration: "none", fontSize: 11, minHeight: 38, flex: "1 1 auto" }}
                        >
                          <MdOpenInNew size={14} /> Open
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="admin-btn admin-btn-primary admin-btn-sm"
                          onClick={() => {
                            if (item.status === "GEMINI_DONE") {
                              void handlePublishService(item);
                            } else {
                              toggleExpand(item.id);
                            }
                          }}
                          disabled={publishingId === item.id || item.status === "PENDING"}
                          style={{ fontSize: 11, minHeight: 38, fontWeight: 700, padding: "5px 10px", flex: "1 1 auto" }}
                        >
                          {publishingId === item.id ? (
                            <span className="admin-spinner" style={{ width: 13, height: 13 }} />
                          ) : (
                            item.status === "GEMINI_DONE" ? <MdCheckCircle size={14} /> : <MdEdit size={14} />
                          )}
                          {item.status === "GEMINI_DONE" ? "Publish" : "Review AI"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item)}
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        style={{ color: "var(--admin-danger)", minHeight: 38, padding: "5px 8px" }}
                        title="Delete from database"
                      >
                        <MdDelete size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Inline Expanded Editor (Zero Sliding!) */}
                  {isExpanded && (
                    <InlineItemEditor
                      item={item}
                      categorySelectOptions={categorySelectOptions}
                      kidsThemeSelectOptions={kidsThemeSelectOptions}
                      isKidsService={isKidsService}
                      onSave={handleSaveItem}
                      onApprove={handleApproveAiContent}
                      onPublish={handlePublishService}
                      onDelete={handleDeleteItem}
                      onCollapse={() => setExpandedId(null)}
                      onCreateCategory={createCategory}
                      onCreateKidsTheme={createKidsTheme}
                      onGenerateAi={handleGenerateAi}
                      isPublishing={publishingId === item.id}
                    />
                  )}
                </div>
              );
            })}

            {/* ── Pagination ───────────────────────────────── */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 16px",
                borderTop: "1px solid var(--admin-border)",
                gap: 10,
              }}
            >
              <button
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={loadPreviousBatch}
                disabled={offset === 0 || isLoading}
                style={{ minHeight: 34 }}
              >
                Previous
              </button>
              <span style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
                {items.length ? `${offset + 1}-${offset + items.length} of ${total}` : "No results"}
              </span>
              <button
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={loadNextBatch}
                disabled={!hasMore || isLoading}
                style={{ minHeight: 34 }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
