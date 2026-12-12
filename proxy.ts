import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { isAdminRole, isReviewerRole, isSuperadminRole } from "@/lib/roles";
import { getMaintenanceStatus } from "@/lib/maintenance";

const COOKIE_NAME = "pf_admin_session";
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("[proxy] JWT_SECRET is not configured; admin sessions are disabled.");
}
const encodedKey = new TextEncoder().encode(JWT_SECRET || "");

const PUBLIC_ADMIN_PATHS = [
  "/admin/login",
  "/admin/unauthorized",
  "/api/admin/auth/login",
  "/api/admin/auth/logout",
  "/api/admin/auth/me",
  "/api/admin/auth/google",
  "/api/admin/auth/google/callback",
];

function isPathMatch(pathname: string, paths: readonly string[]): boolean {
  return paths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    process.env.NODE_ENV === "production" &&
    request.nextUrl.protocol !== "https:"
  ) {
    const secureUrl = request.nextUrl.clone();
    secureUrl.protocol = "https:";
    if (secureUrl.port === "80") secureUrl.port = "";
    return NextResponse.redirect(secureUrl, 308);
  }

  const isPublicAdminPath = isPathMatch(pathname, PUBLIC_ADMIN_PATHS);
  const token = request.cookies.get(COOKIE_NAME)?.value;

  let isValidSession = false;
  let isSuperadmin = false;
  let isReviewer = false;
  if (token) {
    try {
      if (!JWT_SECRET) throw new Error("JWT_SECRET is not configured");
      const { payload } = await jwtVerify(token, encodedKey, {
        algorithms: ["HS256"],
      });
      isValidSession =
        typeof payload.userId === "string" && isAdminRole(payload.role);
      isSuperadmin = isValidSession && isSuperadminRole(payload.role);
      isReviewer = isValidSession && isReviewerRole(payload.role);
    } catch {
      isValidSession = false;
      isSuperadmin = false;
      isReviewer = false;
    }
  }

  // ── Global Website Takedown / Maintenance Gate ──────────
  const maintenance = await getMaintenanceStatus();
  if (maintenance.isDown) {
    const isSuperadminControlRoute =
      isSuperadmin &&
      (pathname.startsWith("/admin") || pathname.startsWith("/api/admin"));

    if (
      pathname !== "/site-down" &&
      !isPublicAdminPath &&
      !isSuperadminControlRoute
    ) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          {
            error: maintenance.message,
            maintenanceMode: true,
          },
          { status: 503 }
        );
      }

      return NextResponse.rewrite(new URL("/site-down", request.url), {
        status: 503,
      });
    }
  }

  // ── Admin Auth Gate ─────────────────────────────────────
  if (pathname === "/admin" || pathname === "/admin/") {
    if (isValidSession) {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (!isValidSession && !isPublicAdminPath) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json(
        { error: "Unauthorized. Authentication required." },
        { status: 401 }
      );
    }

    if (pathname.startsWith("/admin")) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (isReviewer && pathname.startsWith("/api/admin")) {
    const isDeleteRequest =
      (request.method === "DELETE" && pathname !== "/api/admin/save-token") ||
      (request.method === "POST" && pathname === "/api/admin/upload/delete");

    if (isDeleteRequest) {
      return NextResponse.json(
        { error: "Forbidden. Reviewer account cannot delete any data." },
        { status: 403 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|favicon\\.png).*)"],
};
