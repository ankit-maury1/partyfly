import { type ReactNode } from "react";

interface StatsCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  trend?: string;
  trendUp?: boolean;
  color?: "accent" | "success" | "warning" | "danger" | "info";
}

export default function StatsCard({ icon, label, value, trend, trendUp, color = "accent" }: StatsCardProps) {
  const colorMap = {
    accent: { bg: "var(--admin-accent-soft)", text: "var(--admin-accent)" },
    success: { bg: "var(--admin-success-soft)", text: "var(--admin-success)" },
    warning: { bg: "var(--admin-warning-soft)", text: "var(--admin-warning)" },
    danger: { bg: "var(--admin-danger-soft)", text: "var(--admin-danger)" },
    info: { bg: "var(--admin-info-soft)", text: "var(--admin-info)" },
  };

  const c = colorMap[color];

  return (
    <div className="admin-card" style={{ padding: "20px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: c.bg,
            color: c.text,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
          }}
        >
          {icon}
        </div>
        {trend && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: trendUp ? "var(--admin-success)" : "var(--admin-danger)",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            {trendUp ? "↑" : "↓"} {trend}
          </span>
        )}
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: "var(--admin-text)", lineHeight: 1.1, marginBottom: 4 }}>
        {value}
      </div>
      <div style={{ fontSize: 13, color: "var(--admin-text-muted)", fontWeight: 500 }}>
        {label}
      </div>
    </div>
  );
}
