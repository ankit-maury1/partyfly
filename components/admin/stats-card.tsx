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
  const colorClasses = {
    accent: "bg-(--admin-accent-soft) text-(--admin-accent)",
    success: "bg-(--admin-success-soft) text-(--admin-success)",
    warning: "bg-(--admin-warning-soft) text-(--admin-warning)",
    danger: "bg-(--admin-danger-soft) text-(--admin-danger)",
    info: "bg-(--admin-info-soft) text-(--admin-info)",
  };

  return (
    <div className="admin-card admin-stat-card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl ${colorClasses[color]}`}>
          {icon}
        </div>
        {trend && (
          <span className={`text-xs font-semibold flex items-center gap-0.5 ${trendUp ? "text-(--admin-success)" : "text-(--admin-danger)"}`}>
            {trendUp ? "↑" : "↓"} {trend}
          </span>
        )}
      </div>
      <div className="text-3xl font-extrabold text-(--admin-text) leading-tight mb-1">
        {value}
      </div>
      <div className="text-xs text-(--admin-text-muted) font-medium">
        {label}
      </div>
    </div>
  );
}
