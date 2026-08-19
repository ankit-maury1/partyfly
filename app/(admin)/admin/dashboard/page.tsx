"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatsCard from "@/components/admin/stats-card";
import { MdDesignServices, MdCategory, MdChildCare, MdImage, MdStar, MdVisibility, MdAdd, MdTrendingUp } from "react-icons/md";

interface DashboardData {
  stats: {
    totalServices: number;
    activeServices: number;
    inactiveServices: number;
    featuredServices: number;
    totalCategories: number;
    totalKidsThemes: number;
    totalHeroImages: number;
    totalTestimonials: number;
    totalPageViews: number;
  };
  recentServices: any[];
  recentTestimonials: any[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || json.error) {
          // API returned an error shape — don't store it as valid data
          setError(json.error || `HTTP ${r.status}`);
          return;
        }
        setData(json);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="admin-stagger" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="admin-skeleton" style={{ height: 140, borderRadius: 16 }} />
        ))}
      </div>
    );
  }

  if (error) return <div className="admin-empty"><div className="admin-empty-icon">⚠️</div>Error: {error}</div>;
  if (!data || !data.stats) return <div className="admin-empty"><div className="admin-empty-icon">⚠️</div>Failed to load dashboard data</div>;

  const { stats, recentServices = [], recentTestimonials = [] } = data;

  return (
    <div className="admin-animate-in">
      {/* Welcome */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>
          Welcome back! 👋
        </h2>
        <p style={{ color: "var(--admin-text-muted)", fontSize: 14 }}>
          Here&apos;s what&apos;s happening with your PartyFly platform.
        </p>
      </div>

      {/* Stats Grid */}
      <div
        className="admin-stagger"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
          gap: 16,
          marginBottom: 32,
        }}
      >
        <StatsCard icon={<MdDesignServices />} label="Total Services" value={stats.totalServices} color="accent" />
        <StatsCard icon={<MdTrendingUp />} label="Active Services" value={stats.activeServices} color="success" />
        <StatsCard icon={<MdCategory />} label="Categories" value={stats.totalCategories} color="info" />
        <StatsCard icon={<MdChildCare />} label="Kids Themes" value={stats.totalKidsThemes} color="warning" />
        <StatsCard icon={<MdImage />} label="Hero Images" value={stats.totalHeroImages} color="accent" />
        <StatsCard icon={<MdStar />} label="Testimonials" value={stats.totalTestimonials} color="success" />
        <StatsCard icon={<MdVisibility />} label="Total Page Views" value={stats.totalPageViews} color="info" />
        <StatsCard icon={<MdDesignServices />} label="Featured Services" value={stats.featuredServices} color="warning" />
      </div>

      {/* Quick Actions */}
      <div style={{ marginBottom: 32 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, color: "var(--admin-text)" }}>
          Quick Actions
        </h3>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {[
            { label: "Add Service", href: "/admin/services/create", icon: <MdDesignServices size={16} /> },
            { label: "Add Category", href: "/admin/categories", icon: <MdCategory size={16} /> },
            { label: "Add Hero Image", href: "/admin/hero-images", icon: <MdImage size={16} /> },
            { label: "View Analytics", href: "/admin/analytics", icon: <MdVisibility size={16} /> },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="admin-btn admin-btn-secondary admin-btn-sm"
              style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <MdAdd size={14} />
              {action.icon}
              {action.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Items */}
      <div className="admin-recent-grid">
        {/* Recent Services */}
        <div className="admin-card" style={{ padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Recent Services</h3>
            <Link href="/admin/services" style={{ fontSize: 12, color: "var(--admin-accent)", textDecoration: "none", fontWeight: 600 }}>
              View All →
            </Link>
          </div>
          {recentServices.length === 0 ? (
            <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>No services yet</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recentServices.map((s: any) => (
                <div
                  key={s._id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "8px 10px",
                    borderRadius: 10,
                    background: "var(--admin-surface)",
                  }}
                >
                  {s.imageUrl && (
                    <img
                      src={s.imageUrl}
                      alt={s.title}
                      style={{ width: 36, height: 36, borderRadius: 8, objectFit: "cover" }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.title}</div>
                    <div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{s.category}</div>
                  </div>
                  <span className={`admin-badge ${s.isActive ? "admin-badge-success" : "admin-badge-danger"}`}>
                    {s.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Testimonials */}
        <div className="admin-card" style={{ padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Recent Testimonials</h3>
            <Link href="/admin/testimonials" style={{ fontSize: 12, color: "var(--admin-accent)", textDecoration: "none", fontWeight: 600 }}>
              View All →
            </Link>
          </div>
          {recentTestimonials.length === 0 ? (
            <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>No testimonials yet</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recentTestimonials.map((t: any) => (
                <div
                  key={t._id}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 10,
                    background: "var(--admin-surface)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{t.name}</span>
                    <span style={{ fontSize: 12, color: "var(--admin-warning)" }}>{"★".repeat(t.rating)}</span>
                  </div>
                  <p style={{ fontSize: 12, color: "var(--admin-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {t.review}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
