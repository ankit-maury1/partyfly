"use client";

import { useEffect, useState, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/admin/sidebar";
import AdminHeader from "@/components/admin/admin-header";
import { ToastProvider } from "@/components/admin/toast";
import NotificationAlert from "@/components/admin/NotificationAlert";
import PullToRefresh from "@/components/ui/pull-to-refresh";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],

});


// Pages that don't need auth / sidebar
const publicPages = ["/admin/login", "/admin/unauthorized"];

// Page titles mapping
const pageTitles: Record<string, string> = {
  "/admin/dashboard": "Dashboard",
  "/admin/bookings": "Bookings",
  "/admin/services": "Services",
  "/admin/image-pipeline": "Image Pipeline",
  "/admin/services/create": "Create Service",
  "/admin/categories": "Categories",
  "/admin/kids-themes": "Kids Themes",
  "/admin/hero-images": "Hero Images",
  "/admin/analytics": "Analytics",
  "/admin/chat-history": "Chat Analytics",
  "/admin/site-config": "Site Configuration",
};

interface UserSession {
  userId: string;
  email: string;
  name: string;
  role: string;
  avatar?: string;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    return (localStorage.getItem("admin-theme") as "dark" | "light") || "dark";
  });

  // Read theme on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("admin-theme") as "dark" | "light";
    document.documentElement.setAttribute("data-theme", savedTheme || "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.add("theme-transitioning");
    setTheme(nextTheme);
    localStorage.setItem("admin-theme", nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    window.setTimeout(() => {
      document.documentElement.classList.remove("theme-transitioning");
    }, 450);
  }, [theme]);

  const isPublicPage = publicPages.some((p) => pathname === p);

  // Check auth on mount
  useEffect(() => {
    async function checkAuth() {
      if (isPublicPage) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/admin/auth/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          router.push("/admin/login");
        }
      } catch {
        router.push("/admin/login");
      } finally {
        setLoading(false);
      }
    }

    checkAuth();
  }, [pathname, isPublicPage, router]);

  const toggleCollapse = useCallback(() => setSidebarCollapsed((prev) => !prev), []);
  const toggleMobile = useCallback(() => setMobileOpen((prev) => !prev), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  // Get page title
  const pageTitle = (() => {
    for (const [path, title] of Object.entries(pageTitles)) {
      if (pathname === path) return title;
    }
    // Handle dynamic routes like /admin/services/[id]/edit
    if (pathname?.includes("/edit")) return "Edit Service";
    if (pathname?.startsWith("/admin/bookings/")) return "Booking Details";
    return "Admin";
  })();

  const headScript = `
    (function() {
      try {
        var saved = localStorage.getItem('admin-theme');
        var theme = saved || 'dark';
        document.documentElement.setAttribute('data-theme', theme);
      } catch (e) {}
    })();
  `;

  // Public pages (login, unauthorized) — no sidebar/header
  if (isPublicPage) {
    return (
      <html lang="en" className={`${inter.variable} h-full`} suppressHydrationWarning>
        <head>
          <title>PartyFly Admin</title>
          <link rel="icon" href="/favicon.png" />
          <script dangerouslySetInnerHTML={{ __html: headScript }} />
        </head>
        <body style={{ minHeight: "100dvh" }}>
          <ToastProvider>{children}</ToastProvider>
        </body>
      </html>
    );
  }

  // Loading state
  if (loading) {
    return (
      <html lang="en" className={`${inter.variable} h-full`} suppressHydrationWarning>
        <head>
          <title>PartyFly Admin</title>
          <link rel="icon" href="/favicon.png" />
          <script dangerouslySetInnerHTML={{ __html: headScript }} />
        </head>
        <body style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ textAlign: "center" }}>
            <div className="admin-spinner" style={{ width: 36, height: 36, margin: "0 auto 16px" }} />
            <div style={{ color: "var(--admin-text-muted)", fontSize: 14 }}>Loading admin panel...</div>
          </div>
        </body>
      </html>
    );
  }

  // Authenticated layout with sidebar + header
  return (
    <html lang="en" className={`${inter.variable} h-full`} suppressHydrationWarning>
      <head>
        <title>{`${pageTitle} — PartyFly Admin`}</title>
        <link rel="icon" href="/favicon.png" />
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body style={{ minHeight: "100dvh" }}>
        <ToastProvider>
          {/* Real-time notification alert — polls every 20s, full-screen on new booking/contact */}
          <NotificationAlert />

          <Sidebar
            collapsed={sidebarCollapsed}
            mobileOpen={mobileOpen}
            onToggleCollapse={toggleCollapse}
            onCloseMobile={closeMobile}
            userName={user?.name}
            userAvatar={user?.avatar}
            userRole={user?.role}
          />

          <div className={`admin-main ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
            <AdminHeader
              pageTitle={pageTitle}
              onMenuClick={toggleMobile}
              userName={user?.name}
              userAvatar={user?.avatar}
              theme={theme}
              onToggleTheme={toggleTheme}
            />

            <PullToRefresh>
              <main className="admin-content">
                {children}
              </main>
            </PullToRefresh>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
