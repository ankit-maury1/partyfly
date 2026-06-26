import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";
import { createSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

  if (error || !code) {
    return Response.redirect(
      `${baseUrl}/admin/login?error=${encodeURIComponent(error || "No authorization code received")}`
    );
  }

  try {
    // Exchange code for tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID || "441678635741-etsddumsk8rvdlmt5b1pmd1bbh3v9go7.apps.googleusercontent.com",
        client_secret: process.env.GOOGLE_CLIENT_SECRET || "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",
        redirect_uri: `${baseUrl}/api/admin/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return Response.redirect(
        `${baseUrl}/admin/login?error=${encodeURIComponent("Failed to get access token from Google")}`
      );
    }

    // Fetch user profile from Google
    const profileResponse = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
    );

    const profile = await profileResponse.json();

    if (!profile.email) {
      return Response.redirect(
        `${baseUrl}/admin/login?error=${encodeURIComponent("Could not get email from Google")}`
      );
    }

    await dbConnect();

    // Check if user exists in database
    const user = await AdminUser.findOne({
      email: profile.email.toLowerCase().trim(),
    });

    if (!user) {
      // User NOT in database — show unauthorized page
      return Response.redirect(
        `${baseUrl}/admin/unauthorized?email=${encodeURIComponent(profile.email)}`
      );
    }

    if (!user.isActive) {
      return Response.redirect(
        `${baseUrl}/admin/login?error=${encodeURIComponent("Your account has been deactivated")}`
      );
    }

    // Update user profile from Google (avatar, name) and set lastLogin
    user.avatar = profile.picture || user.avatar;
    user.name = profile.name || user.name;
    user.provider = "google";
    user.lastLogin = new Date();
    await user.save();

    // Create JWT session
    await createSession({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
    });

    return Response.redirect(`${baseUrl}/admin/dashboard`);
  } catch (err: any) {
    console.error("Google OAuth callback error:", err);
    return Response.redirect(
      `${baseUrl}/admin/login?error=${encodeURIComponent("Authentication failed. Please try again.")}`
    );
  }
}
