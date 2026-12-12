import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSafeAdminRedirect } from "@/lib/admin-redirect";
import { resolveSecureBaseUrl } from "@/lib/secure-url";

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${resolveSecureBaseUrl(
    process.env.NEXTAUTH_URL,
    "NEXTAUTH_URL"
  )}/api/admin/auth/google/callback`;

  if (!clientId || !clientSecret) {
    return Response.json(
      { error: "Google OAuth is not configured" },
      { status: 500 }
    );
  }

  const state = randomBytes(32).toString("base64url");
  const returnTo =
    getSafeAdminRedirect(request.nextUrl.searchParams.get("redirect")) ?? "/admin/dashboard";
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    state,
  });

  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  const response = NextResponse.redirect(googleAuthUrl);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api/admin/auth/google/callback",
    maxAge: 10 * 60,
  };

  response.cookies.set("pf_admin_oauth_state", state, cookieOptions);
  response.cookies.set("pf_admin_oauth_redirect", returnTo, cookieOptions);
  return response;
}
