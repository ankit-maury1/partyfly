"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useToast } from "@/components/admin/toast";
import {
  MdAdd,
  MdEdit,
  MdDelete,
  MdSearch,
  MdClose,
  MdFilterList,
  MdRefresh,
  MdSort,
  MdArrowUpward,
  MdArrowDownward,
  MdCleaningServices,
  MdTune,
  MdExpandMore,
} from "react-icons/md";
import CreatableMultiSelect, { type CreatableOption } from "@/components/admin/creatable-multi-select";
import type { IService } from "@/types";
import {
  getAdminCategories,
  getAdminKidsThemes,
  getAdminServices,
  updateAdminService,
  deleteAdminService,
  cleanupCategoriesAndThemes,
  type CategoryOption,
  type KidsThemeOption,
} from "@/lib/admin-api";
import { normalizeCategoryList, normalizeThemeList } from "@/lib/category-theme";

const SORT_LABELS: Record<string, string> = {
  newest: "Recently Uploaded",
  updated: "Recently Updated",
  oldest: "Oldest First",
  name_asc: "Name (A to Z)",
  name_desc: "Name (Z to A)",
  price_asc: "Price (Low to High)",
  price_desc: "Price (High to Low)",
  featured: "Featured First",
};

function formatDateOrTimeAgo(dateStrOrDate?: string | Date): string {
  if (!dateStrOrDate) return "";
  const past = new Date(dateStrOrDate);
  if (isNaN(past.getTime())) return "";
  const now = new Date();
  const diffMs = now.getTime() - past.getTime();
  if (diffMs < 0) return "Just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 86400000);
  if (days < 7) return `${days}d ago`;
  return past.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: past.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export default function ServicesPage() {
  const [services, setServices] = useState<IService[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [kidsThemes, setKidsThemes] = useState<KidsThemeOption[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedThemes, setSelectedThemes] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [cleaningCategories, setCleaningCategories] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    Promise.all([
      getAdminCategories(),
      getAdminKidsThemes(),
    ])
      .then(([catData, themeData]) => {
        setCategories(catData.categories || []);
        setKidsThemes(themeData.themes || []);
      })
      .catch((err) => console.error("Failed to load filter metadata:", err));
  }, []);

  const categoryOptions = useMemo<CreatableOption[]>(() => {
    return categories.map((c) => ({
      label: c.name,
      value: c.name,
      icon: c.icon || "🎈",
    }));
  }, [categories]);

  const kidsThemeOptions = useMemo<CreatableOption[]>(() => {
    return kidsThemes.map((t) => ({
      label: t.name,
      value: t.name,
      icon: t.icon || "✨",
    }));
  }, [kidsThemes]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 1500);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
      });

      if (debouncedSearch) params.set("search", debouncedSearch);
      if (selectedCategories.length > 0) {
        params.set("category", selectedCategories.join(","));
      }
      if (selectedThemes.length > 0) {
        params.set("theme", selectedThemes.join(","));
      }
      if (statusFilter === "ACTIVE") params.set("active", "true");
      if (statusFilter === "INACTIVE") params.set("active", "false");
      if (statusFilter === "FEATURED") params.set("featured", "true");
      if (sortBy) params.set("sort", sortBy);

      const data = await getAdminServices(params);
      setServices(data.services || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.total || 0);
    } catch {
      showToast("Failed to load services", "error");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, selectedCategories, selectedThemes, statusFilter, sortBy, showToast]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  async function toggleActive(id: string, isActive: boolean) {
    try {
      await updateAdminService(id, { isActive: !isActive });
      showToast(`Service ${!isActive ? "activated" : "deactivated"}`, "success");
      loadServices();
    } catch {
      showToast("Failed to update status", "error");
    }
  }

  async function deleteService(id: string) {
    if (!confirm("Are you sure you want to delete this service?")) return;
    try {
      await deleteAdminService(id);
      showToast("Service deleted", "success");
      loadServices();
    } catch {
      showToast("Failed to delete", "error");
    }
  }

  async function handleCleanCategories() {
    setCleaningCategories(true);
    try {
      const res = await cleanupCategoriesAndThemes();
      showToast(res.message || "Categories and themes normalized!", "success");
      loadServices();
    } catch (err: any) {
      showToast(err.message || "Failed to normalize categories", "error");
    } finally {
      setCleaningCategories(false);
    }
  }

  const hasActiveFilters = Boolean(
    search.trim() ||
      selectedCategories.length > 0 ||
      selectedThemes.length > 0 ||
      statusFilter !== "ALL" ||
      sortBy !== "newest"
  );

  const advancedFilterCount =
    selectedCategories.length +
    selectedThemes.length +
    (statusFilter !== "ALL" ? 1 : 0);

  function resetAllFilters() {
    setSearch("");
    setSelectedCategories([]);
    setSelectedThemes([]);
    setStatusFilter("ALL");
    setSortBy("newest");
    setPage(1);
  }

  function getCategoryNames(cat: string | string[] | undefined): string[] {
    return normalizeCategoryList(cat, categories);
  }

  function getThemeNames(th: string | string[] | undefined): string[] {
    return normalizeThemeList(th, kidsThemes);
  }

  return (
    <div className="admin-animate-in" style={{ maxWidth: 1400, margin: "0 auto", paddingBottom: 60 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 4px 0" }}>Services Catalog</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)", margin: 0 }}>
            {totalCount > 0 ? `${totalCount} total services` : "Manage and filter all celebration services"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {/* <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            onClick={handleCleanCategories}
            disabled={cleaningCategories}
            title="Clean & normalize duplicate categories and themes"
            style={{ minHeight: 40 }}
          >
            <MdCleaningServices size={18} /> {cleaningCategories ? "Normalizing..." : "Clean Categories"}
          </button> */}
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            onClick={loadServices}
            title="Refresh list"
            style={{ minHeight: 40 }}
          >
            <MdRefresh size={18} />
          </button>
          <Link
            href="/admin/services/create"
            className="admin-btn admin-btn-primary"
            style={{ textDecoration: "none", minHeight: 40 }}
          >
            <MdAdd size={18} /> Add Service
          </Link>
        </div>
      </div>

      {/* Compact Filter Bar */}
      <div
        className="admin-card"
        style={{
          padding: "10px 14px",
          marginBottom: 20,
          display: "flex",
          flexDirection: "column",
          gap: 0,
        }}
      >
        {/* Primary Row: Search + Sort + Filters Toggle */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 220px", minWidth: 180 }}>
            <MdSearch
              size={16}
              style={{
                position: "absolute",
                left: 10,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--admin-text-muted)",
                pointerEvents: "none",
              }}
            />
            <input
              className="admin-input"
              placeholder="Search services..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              style={{
                paddingLeft: 32,
                paddingRight: search ? 30 : 10,
                minHeight: 36,
                height: 36,
                width: "100%",
                fontSize: 13,
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                style={{
                  position: "absolute",
                  right: 6,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "var(--admin-text-muted)",
                  cursor: "pointer",
                  padding: 2,
                  display: "grid",
                  placeItems: "center",
                }}
                title="Clear search"
              >
                <MdClose size={14} />
              </button>
            )}
          </div>

          {/* Sort Dropdown — always visible (most used) */}
          <div style={{ position: "relative", flex: "0 0 auto", minWidth: 155 }}>
            <MdSort
              size={15}
              style={{
                position: "absolute",
                left: 10,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--admin-text-muted)",
                pointerEvents: "none",
                zIndex: 1,
              }}
            />
            <select
              className="admin-select"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              style={{
                minHeight: 36,
                height: 36,
                fontSize: 12,
                paddingLeft: 30,
                paddingRight: 24,
                cursor: "pointer",
                width: "100%",
              }}
              title="Sort services"
              aria-label="Sort services"
            >
              <optgroup label="Date & Activity">
                <option value="newest">Recently Uploaded</option>
                <option value="updated">Recently Updated</option>
                <option value="oldest">Oldest First</option>
              </optgroup>
              <optgroup label="Name">
                <option value="name_asc">Name: A → Z</option>
                <option value="name_desc">Name: Z → A</option>
              </optgroup>
              <optgroup label="Price">
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
              </optgroup>
              <optgroup label="Visibility">
                <option value="featured">Featured First</option>
              </optgroup>
            </select>
          </div>

          {/* Filters Toggle Button */}
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            onClick={() => setShowFilters((p) => !p)}
            style={{
              minHeight: 36,
              height: 36,
              padding: "0 12px",
              fontSize: 12,
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              position: "relative",
              whiteSpace: "nowrap",
            }}
            title="Toggle advanced filters"
          >
            <MdTune size={16} />
            Filters
            {advancedFilterCount > 0 && (
              <span
                style={{
                  background: "var(--admin-accent)",
                  color: "#fff",
                  fontSize: 10,
                  fontWeight: 800,
                  borderRadius: "50%",
                  width: 18,
                  height: 18,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginLeft: 2,
                }}
              >
                {advancedFilterCount}
              </span>
            )}
            <MdExpandMore
              size={16}
              style={{
                transition: "transform 0.2s",
                transform: showFilters ? "rotate(180deg)" : "rotate(0deg)",
              }}
            />
          </button>

          {/* Reset (only when filters active) */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              style={{
                background: "none",
                border: "none",
                color: "var(--admin-accent)",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                padding: "4px 6px",
                whiteSpace: "nowrap",
              }}
              title="Reset all filters"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Expandable Advanced Filters */}
        <div
          style={{
            display: "grid",
            gridTemplateRows: showFilters ? "1fr" : "0fr",
            transition: "grid-template-rows 0.25s ease, opacity 0.2s ease",
            opacity: showFilters ? 1 : 0,
          }}
        >
          <div
            style={{
              minHeight: 0,
              overflow: showFilters ? "visible" : "hidden",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 8,
                paddingTop: 10,
                marginTop: 10,
                borderTop: "1px solid var(--admin-border)",
              }}
            >
              {/* Category Filter */}
              <CreatableMultiSelect
                options={categoryOptions}
                value={selectedCategories}
                onChange={(vals) => {
                  setSelectedCategories(vals);
                  setPage(1);
                }}
                placeholder="Category..."
                emptyLabel="No categories match"
                compactAfter={2}
              />

              {/* Kids Theme Filter */}
              <CreatableMultiSelect
                options={kidsThemeOptions}
                value={selectedThemes}
                onChange={(vals) => {
                  setSelectedThemes(vals);
                  setPage(1);
                }}
                placeholder="Kids theme..."
                emptyLabel="No kids themes match"
                compactAfter={2}
              />

              {/* Status Select */}
              <select
                className="admin-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                style={{ width: "100%", minHeight: 36, height: 36, fontSize: 12 }}
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active Only</option>
                <option value="INACTIVE">Inactive Only</option>
                <option value="FEATURED">Featured Only</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Chips — inline, below bar */}
        {hasActiveFilters && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              paddingTop: 8,
              marginTop: 8,
              borderTop: "1px solid var(--admin-border)",
              flexWrap: "wrap",
            }}
          >
            {selectedCategories.map((c) => {
              const opt = categoryOptions.find((o) => o.value === c);
              return (
                <span
                  key={c}
                  style={{
                    fontSize: 11,
                    padding: "2px 7px",
                    borderRadius: 10,
                    background: "var(--admin-accent-soft)",
                    color: "var(--admin-accent)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 3,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                  onClick={() => setSelectedCategories(selectedCategories.filter((v) => v !== c))}
                  title="Click to remove"
                >
                  {opt?.icon || "🎈"} {opt?.label || c}
                  <MdClose size={12} />
                </span>
              );
            })}

            {selectedThemes.map((t) => {
              const opt = kidsThemeOptions.find((o) => o.value === t);
              return (
                <span
                  key={t}
                  style={{
                    fontSize: 11,
                    padding: "2px 7px",
                    borderRadius: 10,
                    background: "var(--admin-info-soft)",
                    color: "var(--admin-info)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 3,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                  onClick={() => setSelectedThemes(selectedThemes.filter((v) => v !== t))}
                  title="Click to remove"
                >
                  {opt?.icon || "✨"} {opt?.label || t}
                  <MdClose size={12} />
                </span>
              );
            })}

            {statusFilter !== "ALL" && (
              <span
                style={{
                  fontSize: 11,
                  padding: "2px 7px",
                  borderRadius: 10,
                  background: "var(--admin-surface-active)",
                  color: "var(--admin-text)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
                onClick={() => setStatusFilter("ALL")}
                title="Click to remove"
              >
                {statusFilter}
                <MdClose size={12} />
              </span>
            )}

            {sortBy !== "newest" && (
              <span
                style={{
                  fontSize: 11,
                  padding: "2px 7px",
                  borderRadius: 10,
                  background: "var(--admin-surface-active)",
                  color: "var(--admin-text)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
                onClick={() => setSortBy("newest")}
                title="Click to remove"
              >
                <MdSort size={12} />
                {SORT_LABELS[sortBy] || sortBy}
                <MdClose size={12} />
              </span>
            )}
          </div>
        )}
      </div>

      {/* Services List / Table */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="admin-skeleton" style={{ height: 68, borderRadius: 12 }} />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="admin-empty">
          <div className="admin-empty-icon">📦</div>
          <p style={{ fontWeight: 650, margin: "0 0 4px 0" }}>
            {hasActiveFilters ? "No services match your filters" : "No services found"}
          </p>
          {hasActiveFilters ? (
            <button
              className="admin-btn admin-btn-secondary"
              style={{ marginTop: 12 }}
              onClick={resetAllFilters}
            >
              Reset filters
            </button>
          ) : (
            <Link
              href="/admin/services/create"
              className="admin-btn admin-btn-primary"
              style={{ marginTop: 14, textDecoration: "none" }}
            >
              <MdAdd /> Create your first service
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="admin-table-wrapper admin-card" style={{ overflow: "hidden" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th
                    style={{ cursor: "pointer", userSelect: "none" }}
                    onClick={() => {
                      setSortBy((prev) => (prev === "name_asc" ? "name_desc" : "name_asc"));
                      setPage(1);
                    }}
                    title="Click to sort by Name"
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      Service
                      {sortBy === "name_asc" && <MdArrowUpward size={13} style={{ color: "var(--admin-accent)" }} />}
                      {sortBy === "name_desc" && <MdArrowDownward size={13} style={{ color: "var(--admin-accent)" }} />}
                    </span>
                  </th>
                  <th>Classification</th>
                  <th
                    style={{ cursor: "pointer", userSelect: "none" }}
                    onClick={() => {
                      setSortBy((prev) => (prev === "price_asc" ? "price_desc" : "price_asc"));
                      setPage(1);
                    }}
                    title="Click to sort by Price"
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      Price
                      {sortBy === "price_asc" && <MdArrowUpward size={13} style={{ color: "var(--admin-accent)" }} />}
                      {sortBy === "price_desc" && <MdArrowDownward size={13} style={{ color: "var(--admin-accent)" }} />}
                    </span>
                  </th>
                  <th>Status</th>
                  <th>Featured</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((s) => {
                  const catList = getCategoryNames(s.category);
                  const themeList = getThemeNames(s.theme);

                  return (
                    <tr key={s._id}>
                      {/* Photo & Title */}
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          {s.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={s.imageUrl}
                              alt={s.title}
                              style={{ width: 44, height: 44, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: 8,
                                background: "var(--admin-surface-active)",
                                display: "grid",
                                placeItems: "center",
                                flexShrink: 0,
                              }}
                            >
                              🎈
                            </div>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 700,
                                fontSize: 13,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                maxWidth: 260,
                              }}
                            >
                              {s.title}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--admin-text-muted)", marginTop: 2 }}>
                              {sortBy === "updated" ? (
                                <span>Updated {formatDateOrTimeAgo(s.updatedAt || s.createdAt)}</span>
                              ) : (
                                <span>Added {formatDateOrTimeAgo(s.createdAt)}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Categories & Kids Themes */}
                      <td>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", maxWidth: 220 }}>
                          {catList.slice(0, 2).map((c) => (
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
                          {catList.length > 2 && (
                            <span style={{ fontSize: 10, color: "var(--admin-text-muted)" }}>
                              +{catList.length - 2}
                            </span>
                          )}

                          {themeList.slice(0, 2).map((t) => (
                            <span
                              key={t}
                              style={{
                                fontSize: 10,
                                padding: "2px 6px",
                                borderRadius: 4,
                                background: "var(--admin-info-soft)",
                                color: "var(--admin-info)",
                                fontWeight: 600,
                              }}
                            >
                              ✨ {t}
                            </span>
                          ))}
                          {themeList.length > 2 && (
                            <span style={{ fontSize: 10, color: "var(--admin-text-muted)" }}>
                              +{themeList.length - 2}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Pricing */}
                      <td>
                        <div style={{ fontSize: 13 }}>
                          <span
                            style={{
                              textDecoration: "line-through",
                              color: "var(--admin-text-muted)",
                              marginRight: 6,
                              fontSize: 12,
                            }}
                          >
                            ₹{s.priceActual}
                          </span>
                          <span style={{ fontWeight: 750, color: "var(--admin-success)" }}>
                            ₹{s.priceDiscounted}
                          </span>
                        </div>
                      </td>

                      {/* Active Status */}
                      <td>
                        <button
                          className={`admin-toggle ${s.isActive ? "active" : ""}`}
                          onClick={() => toggleActive(s._id, s.isActive)}
                          title={s.isActive ? "Click to deactivate" : "Click to activate"}
                        />
                      </td>

                      {/* Featured */}
                      <td>
                        <span className={`admin-badge ${s.isFeatured ? "admin-badge-accent" : "admin-badge-warning"}`}>
                          {s.isFeatured ? "Featured" : "Normal"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          <Link
                            href={`/admin/services/${s._id}/edit`}
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            style={{ textDecoration: "none", padding: "6px 8px" }}
                            title="Edit Service"
                          >
                            <MdEdit size={16} />
                          </Link>
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            onClick={() => deleteService(s._id)}
                            style={{ color: "var(--admin-danger)", padding: "6px 8px" }}
                            title="Delete Service"
                          >
                            <MdDelete size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards View */}
          <div className="admin-cards-view" style={{ display: "none", flexDirection: "column", gap: 10 }}>
            {services.map((s) => {
              const catList = getCategoryNames(s.category);
              const themeList = getThemeNames(s.theme);

              return (
                <div key={s._id} className="admin-card" style={{ padding: 12 }}>
                  <div style={{ display: "flex", gap: 12, marginBottom: 8 }}>
                    {s.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.imageUrl}
                        alt={s.title}
                        style={{ width: 56, height: 56, borderRadius: 10, objectFit: "cover", flexShrink: 0 }}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 750,
                          fontSize: 14,
                          marginBottom: 2,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {s.title}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--admin-text-muted)", marginBottom: 4 }}>
                        {sortBy === "updated" ? (
                          <span>Updated {formatDateOrTimeAgo(s.updatedAt || s.createdAt)}</span>
                        ) : (
                          <span>Added {formatDateOrTimeAgo(s.createdAt)}</span>
                        )}
                      </div>

                      {/* Tags */}
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 4 }}>
                        {catList.map((c) => (
                          <span
                            key={c}
                            style={{
                              fontSize: 9,
                              padding: "1px 5px",
                              borderRadius: 4,
                              background: "var(--admin-accent-soft)",
                              color: "var(--admin-accent)",
                              fontWeight: 600,
                            }}
                          >
                            {c}
                          </span>
                        ))}
                        {themeList.map((t) => (
                          <span
                            key={t}
                            style={{
                              fontSize: 9,
                              padding: "1px 5px",
                              borderRadius: 4,
                              background: "var(--admin-info-soft)",
                              color: "var(--admin-info)",
                              fontWeight: 600,
                            }}
                          >
                            ✨ {t}
                          </span>
                        ))}
                        {s.isFeatured && (
                          <span className="admin-badge admin-badge-accent" style={{ fontSize: 9, padding: "1px 5px" }}>
                            Featured
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8, borderTop: "1px solid var(--admin-border)" }}>
                    <div>
                      <span
                        style={{
                          textDecoration: "line-through",
                          color: "var(--admin-text-muted)",
                          marginRight: 6,
                          fontSize: 12,
                        }}
                      >
                        ₹{s.priceActual}
                      </span>
                      <span style={{ fontWeight: 800, color: "var(--admin-success)", fontSize: 15 }}>
                        ₹{s.priceDiscounted}
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <button
                        className={`admin-toggle ${s.isActive ? "active" : ""}`}
                        onClick={() => toggleActive(s._id, s.isActive)}
                        title={s.isActive ? "Active" : "Inactive"}
                      />
                      <Link
                        href={`/admin/services/${s._id}/edit`}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ textDecoration: "none", minHeight: 34, padding: "4px 8px" }}
                      >
                        <MdEdit size={15} />
                      </Link>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        onClick={() => deleteService(s._id)}
                        style={{ color: "var(--admin-danger)", minHeight: 34, padding: "4px 8px" }}
                      >
                        <MdDelete size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>
              <div className="admin-pagination">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`admin-page-btn ${page === i + 1 ? "active" : ""}`}
                    onClick={() => setPage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
