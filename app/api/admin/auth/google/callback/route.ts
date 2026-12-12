import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { findAdminUserByEmail } from "@/lib/admin-users";
import { createSession } from "@/lib/auth";
import { getSafeAdminRedirect } from "@/lib/admin-redirect";
import { DEFAULT_ADMIN_ROLE, normalizeAdminRole } from "@/lib/roles";
import { resolveSecureBaseUrl } from "@/lib/secure-url";

const OAUTH_COOKIE_PATH = "/api/admin/auth/google/callback";

function redirectAndClearOAuthCookies(url: URL): NextResponse {
  const response = NextResponse.redirect(url);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: OAUTH_COOKIE_PATH,
    maxAge: 0,
  };
  response.cookies.set("pf_admin_oauth_state", "", cookieOptions);
  response.cookies.set("pf_admin_oauth_redirect", "", cookieOptions);
  return response;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const baseUrl = resolveSecureBaseUrl(
    process.env.NEXTAUTH_URL,
    "NEXTAUTH_URL"
  );

  const receivedState = searchParams.get("state");
  const expectedState = request.cookies.get("pf_admin_oauth_state")?.value;
  const statesMatch =
    receivedState !== null &&
    expectedState !== undefined &&
    Buffer.byteLength(receivedState) === Buffer.byteLength(expectedState) &&
    timingSafeEqual(Buffer.from(receivedState), Buffer.from(expectedState));

  if (!statesMatch) {
    return redirectAndClearOAuthCookies(
      new URL(`/admin/login?error=${encodeURIComponent("Invalid OAuth state")}`, baseUrl)
    );
  }

  if (error || !code) {
    return redirectAndClearOAuthCookies(
      new URL(
        `/admin/login?error=${encodeURIComponent(error || "No authorization code received")}`,
        baseUrl
      )
    );
  }

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return redirectAndClearOAuthCookies(
        new URL(
          `/admin/login?error=${encodeURIComponent("Google OAuth is not configured")}`,
          baseUrl
        )
      );
    }

    // Exchange code for tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${baseUrl}/api/admin/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return redirectAndClearOAuthCookies(
        new URL(
          `/admin/login?error=${encodeURIComponent("Failed to get access token from Google")}`,
          baseUrl
        )
      );
    }

    // Fetch user profile from Google
    const profileResponse = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
    );

    const profile = await profileResponse.json();

    if (!profile.email) {
      return redirectAndClearOAuthCookies(
        new URL(
          `/admin/login?error=${encodeURIComponent("Could not get email from Google")}`,
          baseUrl
        )
      );
    }

    await dbConnect();

    // Check if user exists in database
    const user = await findAdminUserByEmail(profile.email);

    if (!user) {
      // User NOT in database — show unauthorized page
      return redirectAndClearOAuthCookies(
        new URL(`/admin/unauthorized?email=${encodeURIComponent(profile.email)}`, baseUrl)
      );
    }

    if (!user.isActive) {
      return redirectAndClearOAuthCookies(
        new URL(
          `/admin/login?error=${encodeURIComponent("Your account has been deactivated")}`,
          baseUrl
        )
      );
    }

    const role = user.role ? normalizeAdminRole(user.role) : DEFAULT_ADMIN_ROLE;
    if (!role) {
      return redirectAndClearOAuthCookies(
        new URL(`/admin/unauthorized?email=${encodeURIComponent(profile.email)}`, baseUrl)
      );
    }

    // Update user profile from Google (avatar, name) and set lastLogin
    user.avatar = profile.picture || user.avatar;
    user.name = profile.name || user.name;
    user.provider = "google";
    user.role = role;
    user.lastLogin = new Date();
    await user.save();

    // Create JWT session
    await createSession({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      role,
      avatar: user.avatar,
    });

    const returnTo =
      getSafeAdminRedirect(request.cookies.get("pf_admin_oauth_redirect")?.value) ??
      "/admin/dashboard";
    return redirectAndClearOAuthCookies(new URL(returnTo, baseUrl));
  } catch (err: unknown) {
    console.error("Google OAuth callback error:", err);
    return redirectAndClearOAuthCookies(
      new URL(
        `/admin/login?error=${encodeURIComponent("Authentication failed. Please try again.")}`,
        baseUrl
      )
    );
  }
}
