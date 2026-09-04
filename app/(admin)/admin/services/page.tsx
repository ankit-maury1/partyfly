"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/admin/toast";
import { MdAdd, MdEdit, MdDelete, MdSearch, MdVisibility, MdVisibilityOff } from "react-icons/md";
import { formatDisplaySlug } from "@/lib/format";

export default function ServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const { showToast } = useToast();

  async function loadServices() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15", search });
      const res = await fetch(`/api/admin/services?${params}`);
      const data = await res.json();
      setServices(data.services || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch { showToast("Failed to load services", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadServices(); }, [page, search]);

  async function toggleActive(id: string, isActive: boolean) {
    try {
      await fetch(`/api/admin/services/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      });
      showToast(`Service ${!isActive ? "activated" : "deactivated"}`, "success");
      loadServices();
    } catch { showToast("Failed to update", "error"); }
  }

  async function deleteService(id: string) {
    if (!confirm("Are you sure you want to delete this service?")) return;
    try {
      await fetch(`/api/admin/services/${id}`, { method: "DELETE" });
      showToast("Service deleted", "success");
      loadServices();
    } catch { showToast("Failed to delete", "error"); }
  }

  return (
    <div className="admin-animate-in">
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Services</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>Manage all your decoration services</p>
        </div>
        <Link href="/admin/services/create" className="admin-btn admin-btn-primary" style={{ textDecoration: "none" }}>
          <MdAdd size={18} /> Add Service
        </Link>
      </div>

      {/* Search */}
      <div style={{ marginBottom: 20, position: "relative" }}>
        <MdSearch size={18} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--admin-text-muted)" }} />
        <input
          className="admin-input"
          placeholder="Search services..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          style={{ paddingLeft: 38 }}
        />
      </div>

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="admin-skeleton" style={{ height: 72, borderRadius: 12 }} />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="admin-empty">
          <div className="admin-empty-icon">📦</div>
          <p>No services found</p>
          <Link href="/admin/services/create" className="admin-btn admin-btn-primary" style={{ marginTop: 16, textDecoration: "none" }}>
            <MdAdd /> Create your first service
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="admin-table-wrapper admin-card" style={{ overflow: "hidden" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Service</th>
                  {/* <th>Category</th> */}
                  <th>Price</th>
                  <th>Status</th>
                  <th>Featured</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        {s.imageUrl && <img src={s.imageUrl} alt={s.title} style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover" }} />}
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{s.title}</div>
                          {/* <div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{s.slug}</div> */}
                        </div>
                      </div>
                    </td>
                    {/* <td>
                      <span className="admin-badge admin-badge-info">
                        {Array.isArray(s.category) ? s.category.map(formatDisplaySlug).join(", ") : formatDisplaySlug(s.category)}
                      </span>
                    </td> */}
                    <td>
                      <div style={{ fontSize: 13 }}>
                        <span style={{ textDecoration: "line-through", color: "var(--admin-text-muted)", marginRight: 6 }}>₹{s.priceActual}</span>
                        <span style={{ fontWeight: 700, color: "var(--admin-success)" }}>₹{s.priceDiscounted}</span>
                      </div>
                    </td>
                    <td>
                      <button className={`admin-toggle ${s.isActive ? "active" : ""}`} onClick={() => toggleActive(s._id, s.isActive)} />
                    </td>
                    <td>
                      <span className={`admin-badge ${s.isFeatured ? "admin-badge-accent" : "admin-badge-warning"}`}>
                        {s.isFeatured ? "Featured" : "Normal"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Link href={`/admin/services/${s._id}/edit`} className="admin-btn admin-btn-ghost admin-btn-sm" style={{ textDecoration: "none" }}>
                          <MdEdit size={16} />
                        </Link>
                        <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => deleteService(s._id)} style={{ color: "var(--admin-danger)" }}>
                          <MdDelete size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="admin-cards-view" style={{ display: "none", flexDirection: "column", gap: 10 }}>
            {services.map((s) => (
              <div key={s._id} className="admin-card" style={{ padding: 10 }}>
                <div style={{ display: "flex", gap: 12, marginBottom: 10 }}>
                  {s.imageUrl && <img src={s.imageUrl} alt={s.title} style={{ width: 56, height: 56, borderRadius: 10, objectFit: "cover" }} />}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{s.title}</div>
                    {/* <span className="admin-badge admin-badge-info" style={{ marginRight: 6 }}>
                      {Array.isArray(s.category) ? s.category.map(formatDisplaySlug).join(", ") : formatDisplaySlug(s.category)}
                    </span> */}
                    {s.isFeatured && <span className="admin-badge admin-badge-accent">Featured</span>}
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ textDecoration: "line-through", color: "var(--admin-text-muted)", marginRight: 6, fontSize: 12 }}>₹{s.priceActual}</span>
                    <span style={{ fontWeight: 700, color: "var(--admin-success)", fontSize: 15 }}>₹{s.priceDiscounted}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <button className={`admin-toggle ${s.isActive ? "active" : ""}`} onClick={() => toggleActive(s._id, s.isActive)} />
                    <Link href={`/admin/services/${s._id}/edit`} className="admin-btn admin-btn-ghost admin-btn-sm" style={{ textDecoration: "none" }}>
                      <MdEdit size={16} />
                    </Link>
                    <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => deleteService(s._id)} style={{ color: "var(--admin-danger)" }}>
                      <MdDelete size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>
              <div className="admin-pagination">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button key={i} className={`admin-page-btn ${page === i + 1 ? "active" : ""}`} onClick={() => setPage(i + 1)}>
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
