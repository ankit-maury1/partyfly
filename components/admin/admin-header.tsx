"use client";

import { MdMenu, MdLogout, MdLightMode, MdDarkMode } from "react-icons/md";

interface AdminHeaderProps {
  pageTitle: string;
  onMenuClick: () => void;
  userName?: string;
  userAvatar?: string;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

export default function AdminHeader({
  pageTitle,
  onMenuClick,
  userName,
  userAvatar,
  theme,
  onToggleTheme,
}: AdminHeaderProps) {
  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  return (
    <header className="admin-header">
      {/* Hamburger (mobile) */}
      <button
        onClick={onMenuClick}
        style={{
          background: "transparent",
          border: "none",
          color: "var(--admin-text-secondary)",
          cursor: "pointer",
          padding: 6,
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        className="md:hidden"
      >
        <MdMenu size={24} />
      </button>

      {/* Page title */}
      <h1 style={{ fontSize: 18, fontWeight: 700, color: "var(--admin-text)", flex: 1 }}>
        {pageTitle}
      </h1>

      {/* Controls Area (Theme Toggle + Mobile User Menu) */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* Theme Toggle Button */}
        <button
          onClick={onToggleTheme}
          style={{
            background: "var(--admin-surface)",
            border: "1px solid var(--admin-border)",
            color: "var(--admin-text-secondary)",
            cursor: "pointer",
            width: 36,
            height: 36,
            borderRadius: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 0,
            outline: "none",
          }}
          className="admin-theme-toggle"
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {theme === "dark" ? (
            <MdLightMode size={20} className="theme-icon-sun" style={{ color: "#fbbf24" }} />
          ) : (
            <MdDarkMode size={20} className="theme-icon-moon" style={{ color: "#d946ef" }} />
          )}
        </button>

        {/* User area (mobile only) */}
        <div className="flex items-center gap-3 md:hidden">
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
          <button
            onClick={handleLogout}
            style={{
              background: "transparent", border: "none",
              color: "var(--admin-text-muted)", cursor: "pointer",
              padding: 4, display: "flex",
            }}
          >
            <MdLogout size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
