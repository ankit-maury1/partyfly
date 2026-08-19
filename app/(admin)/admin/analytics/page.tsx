"use client";

import { useEffect, useState } from "react";
import StatsCard from "@/components/admin/stats-card";
import { MdVisibility, MdToday, MdTrendingUp, MdOpenInNew } from "react-icons/md";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";

const ranges = [
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
  { value: "all", label: "All Time" },
];

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("7d");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/admin/analytics?range=${range}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || json.error) {
          setError(json.error || `HTTP ${r.status}`);
          return;
        }
        setData(json);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [range]);

  if (loading) {
    return (
      <div className="admin-animate-in">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="admin-skeleton" style={{ height: 120, borderRadius: 16 }} />)}
        </div>
        <div className="admin-skeleton" style={{ height: 300, borderRadius: 16 }} />
      </div>
    );
  }

  if (error) return <div className="admin-empty"><div className="admin-empty-icon">📊</div>Error: {error}</div>;
  if (!data) return <div className="admin-empty"><div className="admin-empty-icon">📊</div>Failed to load analytics</div>;

  const chartData = (data.viewsOverTime || []).map((d: any) => ({
    date: new Date(d._id).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
    views: d.count,
  }));

  return (
    <div className="admin-animate-in">
      {/* Header with range selector */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Analytics</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>See what your visitors are looking at most</p>
        </div>
        <div style={{ display: "flex", gap: 4, background: "var(--admin-surface)", borderRadius: 10, padding: 3 }}>
          {ranges.map((r) => (
            <button
              key={r.value}
              onClick={() => setRange(r.value)}
              style={{
                padding: "6px 14px", borderRadius: 8, border: "none", fontSize: 12, fontWeight: 600,
                cursor: "pointer", transition: "all 0.15s ease",
                background: range === r.value ? "var(--admin-accent)" : "transparent",
                color: range === r.value ? "white" : "var(--admin-text-secondary)",
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="admin-stagger" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
        <StatsCard icon={<MdVisibility />} label="Total Views" value={data.totalViews || 0} color="accent" />
        <StatsCard icon={<MdToday />} label="Views Today" value={data.todayViews || 0} color="success" />
        <StatsCard icon={<MdTrendingUp />} label="Top Pages" value={data.topPages?.length || 0} color="info" />
      </div>

      {/* Views Over Time Chart */}
      <div className="admin-card" style={{ padding: 12, marginBottom: 24 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Views Over Time</h3>
        {chartData.length === 0 ? (
          <div className="admin-empty" style={{ padding: 24 }}>
            <p style={{ fontSize: 13 }}>No page view data for this period yet. Views will appear here as visitors browse your site.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d946ef" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#d946ef" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--admin-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--admin-text-secondary)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--admin-text-secondary)" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--admin-bg-alt)",
                  border: "1px solid var(--admin-border)",
                  borderRadius: 10,
                  fontSize: 13,
                  color: "var(--admin-text)",
                }}
              />
              <Area type="monotone" dataKey="views" stroke="#d946ef" strokeWidth={2} fill="url(#viewsGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 20 }}>
        {/* Top Services */}
        <div className="admin-card" style={{ padding: 12 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Most Viewed Services</h3>
          {(!data.topServices || data.topServices.length === 0) ? (
            <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>No service view data yet</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={data.topServices.slice(0, 7).map((s: any) => ({ name: s.title?.slice(0, 18) || "Untitled", views: s.pageViews || 0 }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--admin-border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--admin-text-secondary)" }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 10, fill: "var(--admin-text-secondary)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "var(--admin-bg-alt)", border: "1px solid var(--admin-border)", borderRadius: 10, fontSize: 13, color: "var(--admin-text)" }} />
                  <Bar dataKey="views" fill="#d946ef" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                {data.topServices.slice(0, 5).map((s: any, i: number) => (
                  <div key={s._id || i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", borderRadius: 8, background: "var(--admin-surface)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ width: 22, height: 22, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, background: "var(--admin-accent-soft)", color: "var(--admin-accent)" }}>{i + 1}</span>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{s.title}</span>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "var(--admin-accent)" }}>{s.pageViews || 0} views</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Top Categories */}
        <div className="admin-card" style={{ padding: 12 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Top Categories</h3>
          {(!data.topCategories || data.topCategories.length === 0) ? (
            <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>No category view data yet</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {data.topCategories.map((c: any, i: number) => {
                const max = data.topCategories[0]?.count || 1;
                const pct = Math.round((c.count / max) * 100);
                return (
                  <div key={c._id}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                      <span style={{ fontWeight: 500 }}>{c._id}</span>
                      <span style={{ color: "var(--admin-text-muted)" }}>{c.count} views</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 3, background: "var(--admin-surface)" }}>
                      <div style={{ height: "100%", borderRadius: 3, width: `${pct}%`, background: "linear-gradient(90deg, var(--admin-gradient-start), var(--admin-gradient-mid))", transition: "width 0.5s ease" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Pages */}
        <div className="admin-card" style={{ padding: 12 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Top Pages</h3>
          {(!data.topPages || data.topPages.length === 0) ? (
            <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>No page view data yet</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {data.topPages.map((p: any, i: number) => (
                <div key={p._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", borderRadius: 8, background: "var(--admin-surface)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--admin-text-muted)", width: 18 }}>{i + 1}</span>
                    <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p._id}</span>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--admin-info)", flexShrink: 0, marginLeft: 8 }}>{p.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Referrers */}
        <div className="admin-card" style={{ padding: 12 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Top Referrers</h3>
          {(!data.topReferrers || data.topReferrers.length === 0) ? (
            <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>No referrer data yet</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {data.topReferrers.map((r: any, i: number) => (
                <div key={r._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", borderRadius: 8, background: "var(--admin-surface)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                    <MdOpenInNew size={14} style={{ color: "var(--admin-text-muted)", flexShrink: 0 }} />
                    <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r._id}</span>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--admin-success)", flexShrink: 0, marginLeft: 8 }}>{r.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
