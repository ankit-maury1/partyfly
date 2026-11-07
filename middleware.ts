import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "pf_admin_session";
const JWT_SECRET = process.env.JWT_SECRET || "pf_admin_jwt_secret_2026_change_me_later";
const encodedKey = new TextEncoder().encode(JWT_SECRET);

// Publicly accessible admin endpoints that don't require an active session
const PUBLIC_ADMIN_PATHS = [
  "/admin/login",
  "/admin/unauthorized",
  "/api/admin/auth/login",
  "/api/admin/auth/google",
  "/api/admin/auth/google/callback",
  // "/api/admin/bulk-import",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isPublicAdminPath = PUBLIC_ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const token = request.cookies.get(COOKIE_NAME)?.value;

  let isValidSession = false;
  if (token) {
    try {
      await jwtVerify(token, encodedKey, { algorithms: ["HS256"] });
      isValidSession = true;
    } catch {
      isValidSession = false;
    }
  }

  // Redirect authenticated users away from login page to dashboard
  if (pathname === "/admin/login" || pathname === "/admin/login/") {
    if (isValidSession) {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
    return NextResponse.next();
  }

  // Redirect /admin root to /admin/dashboard or /admin/login
  if (pathname === "/admin" || pathname === "/admin/") {
    if (isValidSession) {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  // If path is a protected admin route and no valid session
  if (!isValidSession && !isPublicAdminPath) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json(
        { error: "Unauthorized. Authentication required." },
        { status: 401 }
      );
    }

    if (pathname.startsWith("/admin")) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
