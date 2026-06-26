"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function UnauthorizedContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email");

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--admin-bg)",
        padding: 16,
      }}
    >
      <div className="admin-animate-in" style={{ textAlign: "center", maxWidth: 440 }}>
        {/* Icon */}
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 20,
            background: "var(--admin-danger-soft)",
            color: "var(--admin-danger)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 36,
            marginBottom: 24,
          }}
        >
          🔒
        </div>

        <h1 style={{ fontSize: 28, fontWeight: 800, color: "var(--admin-text)", marginBottom: 8 }}>
          Unauthorized Access
        </h1>

        <p style={{ fontSize: 15, color: "var(--admin-text-secondary)", lineHeight: 1.6, marginBottom: 8 }}>
          The email address <strong style={{ color: "var(--admin-accent)" }}>{email || "you used"}</strong> is
          not registered as an admin.
        </p>

        <p style={{ fontSize: 14, color: "var(--admin-text-muted)", lineHeight: 1.6, marginBottom: 32 }}>
          Please check your email and try again, or contact the site administrator to get access.
        </p>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link
            href="/admin/login"
            className="admin-btn admin-btn-primary"
            style={{ textDecoration: "none" }}
          >
            Try Another Account
          </Link>
          <Link
            href="/"
            className="admin-btn admin-btn-secondary"
            style={{ textDecoration: "none" }}
          >
            Go to Website
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function UnauthorizedPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--admin-bg)" }}>
          <div className="admin-spinner" style={{ width: 36, height: 36 }} />
        </div>
      }
    >
      <UnauthorizedContent />
    </Suspense>
  );
}
