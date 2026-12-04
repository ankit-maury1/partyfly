"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { MdLightMode, MdDarkMode } from "react-icons/md";
import { withTimeout } from "@/lib/with-timeout";
import { getSafeAdminRedirect } from "@/lib/admin-redirect";

const DEFAULT_ADMIN_REDIRECT = "/admin/dashboard";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState(errorParam || "");
  const [showPassword, setShowPassword] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("admin-theme") as "dark" | "light";
    if (saved) {
      setTheme(saved);
    }

    async function checkExistingAuth() {
      try {
        const data = await withTimeout(async (signal) => {
          const res = await fetch("/api/admin/auth/me", {
            credentials: "same-origin",
            cache: "no-store",
            signal,
          });
          return res.ok ? res.json() : null;
        }, 10_000);
        if (data?.user) {
          router.replace("/admin/dashboard");
        }
      } catch {
        // Not authenticated or network error
      } finally {
        setCheckingAuth(false);
      }
    }

    checkExistingAuth();
  }, [router]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("admin-theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { res, data } = await withTimeout(async (signal) => {
        const res = await fetch("/api/admin/auth/login", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        return { res, data: await res.json() };
      }, 20_000);

      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }

      window.location.assign(
        getSafeAdminRedirect(searchParams.get("redirect")) ?? DEFAULT_ADMIN_REDIRECT
      );
    } catch (error) {
      setError(
        error instanceof Error && error.name === "AbortError"
          ? "Sign-in timed out. Check your connection and try again."
          : "Network error. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleLogin() {
    const redirect = getSafeAdminRedirect(searchParams.get("redirect"));
    const query = redirect ? `?redirect=${encodeURIComponent(redirect)}` : "";
    window.location.href = `/api/admin/auth/google${query}`;
  }

  if (checkingAuth) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--admin-bg)",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div className="admin-spinner" style={{ width: 36, height: 36, margin: "0 auto 16px" }} />
          <div style={{ color: "var(--admin-text-muted)", fontSize: 14 }}>Checking session...</div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--admin-bg)",
        padding: 16,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Floating Theme Toggle */}
      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 10 }}>
        <button
          onClick={toggleTheme}
          style={{
            background: "var(--admin-bg-alt)",
            border: "1px solid var(--admin-border)",
            color: "var(--admin-text-secondary)",
            cursor: "pointer",
            width: 38,
            height: 38,
            borderRadius: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 0,
            outline: "none",
            boxShadow: "var(--admin-shadow)",
            transition: "all 0.25s cubic-bezier(0.25, 1, 0.5, 1)",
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
      </div>
      {/* Background decorations */}
      <div
        style={{
          position: "absolute",
          top: -120,
          right: -120,
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: "linear-gradient(135deg, var(--admin-gradient-start), var(--admin-gradient-mid))",
          opacity: 0.06,
          filter: "blur(80px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -120,
          left: -120,
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: "linear-gradient(135deg, var(--admin-gradient-mid), var(--admin-gradient-end))",
          opacity: 0.06,
          filter: "blur(80px)",
        }}
      />

      <div
        className="admin-animate-in"
        style={{
          width: "100%",
          maxWidth: 420,
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: "linear-gradient(135deg, var(--admin-gradient-start), var(--admin-gradient-mid))",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 24,
              color: "white",
              marginBottom: 16,
              boxShadow: "0 8px 32px var(--admin-accent-soft)",
            }}
          >
            P
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--admin-text)", marginBottom: 4 }}>
            Welcome Back
          </h1>
          <p style={{ fontSize: 14, color: "var(--admin-text-muted)" }}>
            Sign in to PartyFly Admin Panel
          </p>
        </div>

        {/* Login Card */}
        <div
          className="admin-card"
          style={{
            padding: 28,
            borderRadius: 20,
            background: "var(--admin-bg-alt)",
            border: "1px solid var(--admin-border)",
          }}
        >
          {/* Error message */}
          {error && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                background: "var(--admin-danger-soft)",
                color: "var(--admin-danger)",
                fontSize: 13,
                fontWeight: 500,
                marginBottom: 20,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" />
                <path strokeLinecap="round" d="M12 8v4m0 4h.01" />
              </svg>
              {error}
            </div>
          )}

          {/* Google Login */}
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            style={{
              width: "100%",
              padding: "12px 16px",
              borderRadius: 12,
              border: "1px solid var(--admin-border)",
              background: "var(--admin-surface)",
              color: "var(--admin-text)",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              transition: "all 0.2s ease",
              marginBottom: 20,
            }}
          >
            {/* Google Icon */}
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>

          {/* Divider */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div style={{ flex: 1, height: 1, background: "var(--admin-border)" }} />
            <span style={{ fontSize: 12, color: "var(--admin-text-muted)", fontWeight: 500 }}>
              or sign in with email
            </span>
            <div style={{ flex: 1, height: 1, background: "var(--admin-border)" }} />
          </div>

          {/* Email/Password Form */}
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label className="admin-label" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                className="admin-input"
                placeholder="admin@partyfly.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label className="admin-label" htmlFor="password">
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="admin-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: 8,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: "var(--admin-text-muted)",
                    cursor: "pointer",
                    padding: 4,
                    fontSize: 18,
                  }}
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="admin-btn admin-btn-primary"
              style={{ width: "100%", padding: "12px 16px", fontSize: 15, borderRadius: 12 }}
            >
              {loading ? (
                <>
                  <span className="admin-spinner" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <p style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
            PartyFly Admin Panel • Only authorized users can sign in
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--admin-bg)" }}>
          <div className="admin-spinner" style={{ width: 36, height: 36 }} />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
