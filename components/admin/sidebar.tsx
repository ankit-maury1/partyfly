"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ALL_ADMIN_ACCESS_ROLES,
  SUPERADMIN_ONLY_ROLES,
  getRoleLabel,
  hasRequiredRole,
  type AdminRole,
} from "@/lib/roles";
import {
  MdDashboard,
  MdDesignServices,
  MdCategory,
  MdChildCare,
  MdImage,
  MdSettings,
  MdAnalytics,
  MdEventNote,
  MdLogout,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdPublic,
  MdOpenInNew,
  MdAutoAwesome,
  MdChat,
  MdPowerSettingsNew,
} from "react-icons/md";

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  userName?: string;
  userAvatar?: string;
  userRole?: AdminRole | string;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number }>;
  roles: readonly AdminRole[];
}

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: MdDashboard, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Bookings", href: "/admin/bookings", icon: MdEventNote, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Services", href: "/admin/services", icon: MdDesignServices, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Image Pipeline", href: "/admin/image-pipeline", icon: MdAutoAwesome, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Categories", href: "/admin/categories", icon: MdCategory, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Kids Themes", href: "/admin/kids-themes", icon: MdChildCare, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Hero Images", href: "/admin/hero-images", icon: MdImage, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Analytics", href: "/admin/analytics", icon: MdAnalytics, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Chat History", href: "/admin/chat-history", icon: MdChat, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Site Config", href: "/admin/site-config", icon: MdSettings, roles: ALL_ADMIN_ACCESS_ROLES },
  { label: "Website Status", href: "/admin/site-status", icon: MdPowerSettingsNew, roles: SUPERADMIN_ONLY_ROLES },
];

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  userName,
  userAvatar,
  userRole,
}: SidebarProps) {
  const pathname = usePathname();

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={`sidebar-overlay ${mobileOpen ? "active" : ""}`}
        onClick={onCloseMobile}
      />

      {/* Sidebar */}
      <aside
        className={`admin-sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}
      >
        {/* Logo area */}
        <div
          style={{
            padding: collapsed ? "20px 12px" : "20px 20px",
            borderBottom: "1px solid var(--admin-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            minHeight: 64,
          }}
        >
          {!collapsed && (
            <Link href="/admin/dashboard" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "linear-gradient(135deg, var(--admin-gradient-start), var(--admin-gradient-mid))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: 18,
                  color: "white",
                }}
              >
                P
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "var(--admin-text)" }}>
                  Party<span style={{ color: "var(--admin-accent)" }}>Fly</span>
                </div>
                <div style={{ fontSize: 10, color: "var(--admin-text-muted)", letterSpacing: 1, textTransform: "uppercase" }}>
                  Admin Panel
                </div>
              </div>
            </Link>
          )}

          {collapsed && (
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "linear-gradient(135deg, var(--admin-gradient-start), var(--admin-gradient-mid))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 18,
                color: "white",
              }}
            >
              P
            </div>
          )}

          {/* Close button on mobile */}
          <button
            onClick={onCloseMobile}
            className="admin-btn-ghost"
            style={{
              display: "none",
              width: 32, height: 32, padding: 0, border: "none",
              background: "transparent", color: "var(--admin-text-muted)", cursor: "pointer",
            }}
            // Show on mobile via CSS
            id="sidebar-close-mobile"
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: "12px 8px", overflowY: "auto" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {navItems
            .filter((item) => !userRole || hasRequiredRole(userRole, item.roles))
            .map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: collapsed ? "10px 0" : "10px 12px",
                    borderRadius: 10,
                    textDecoration: "none",
                    fontSize: 14,
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? "var(--admin-accent)" : "var(--admin-text-secondary)",
                    background: isActive ? "var(--admin-accent-soft)" : "transparent",
                    transition: "all 0.15s ease",
                    justifyContent: collapsed ? "center" : "flex-start",
                    position: "relative",
                  }}
                  title={collapsed ? item.label : undefined}
                >
                  {isActive && (
                    <div
                      style={{
                        position: "absolute",
                        left: collapsed ? "50%" : 0,
                        top: collapsed ? 0 : "50%",
                        transform: collapsed ? "translateX(-50%)" : "translateY(-50%)",
                        width: collapsed ? 20 : 3,
                        height: collapsed ? 3 : 20,
                        borderRadius: 2,
                        background: "var(--admin-accent)",
                      }}
                    />
                  )}
                  <Icon size={20} />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </div>

          {/* Public Mode Button */}
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--admin-border)" }}>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={onCloseMobile}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: collapsed ? "10px 0" : "10px 12px",
                borderRadius: 10,
                textDecoration: "none",
                fontSize: 13,
                fontWeight: 600,
                color: "var(--admin-accent)",
                background: "var(--admin-accent-soft)",
                border: "1px solid rgba(236, 72, 153, 0.2)",
                transition: "all 0.15s ease",
                justifyContent: collapsed ? "center" : "space-between",
              }}
              title={collapsed ? "View Live Website (Public Mode)" : undefined}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <MdPublic size={19} />
                {!collapsed && <span>Public Mode</span>}
              </div>
              {!collapsed && (
                <MdOpenInNew size={15} style={{ opacity: 0.8 }} />
              )}
            </Link>
          </div>
        </nav>

        {/* Collapse toggle (desktop only) */}
        <div
          style={{
            padding: "12px 8px",
            borderTop: "1px solid var(--admin-border)",
          }}
        >
          <button
            onClick={onToggleCollapse}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: collapsed ? "10px 0" : "10px 12px",
              borderRadius: 10,
              border: "none",
              background: "transparent",
              color: "var(--admin-text-muted)",
              cursor: "pointer",
              width: "100%",
              justifyContent: collapsed ? "center" : "flex-start",
              fontSize: 13,
              fontWeight: 500,
              transition: "all 0.15s ease",
            }}
            className="hidden md:flex"
          >
            {collapsed ? <MdChevronRight size={20} /> : <MdChevronLeft size={20} />}
            {!collapsed && <span>Collapse</span>}
          </button>

          {/* User info */}
          {!collapsed && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                borderRadius: 10,
                background: "var(--admin-surface)",
                marginTop: 8,
              }}
            >
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={userName || "Admin"}
                  style={{ width: 32, height: 32, borderRadius: 8, objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: "linear-gradient(135deg, var(--admin-gradient-start), var(--admin-gradient-mid))",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "white", fontWeight: 700, fontSize: 13,
                  }}
                >
                  {(userName || "A").charAt(0).toUpperCase()}
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--admin-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {userName || "Admin"}
                </div>
                <div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
                  {getRoleLabel(userRole)}
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Logout"
                style={{
                  background: "transparent", border: "none",
                  color: "var(--admin-text-muted)", cursor: "pointer",
                  padding: 4, borderRadius: 6, display: "flex",
                }}
              >
                <MdLogout size={18} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* CSS for mobile close button */}
      <style>{`
        @media (max-width: 768px) {
          #sidebar-close-mobile { display: flex !important; }
        }
      `}</style>
    </>
  );
}
