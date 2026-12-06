import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";
import { comparePassword, createSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { DEFAULT_ADMIN_ROLE, normalizeAdminRole } from "@/lib/roles";

export async function POST(request: NextRequest) {
  try {
    // Rate limiting: 5 attempts per 15 minutes per IP
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || request.headers.get("x-real-ip")
      || "unknown";

    const rateLimit = checkRateLimit(`login:${ip}`, {
      windowMs: 15 * 60 * 1000,
      maxAttempts: 5,
    });

    if (!rateLimit.allowed) {
      const retryAfterMinutes = Math.ceil(rateLimit.resetIn / 60000);
      return Response.json(
        { error: `Too many login attempts. Please try again in ${retryAfterMinutes} minute(s).` },
        { status: 429, headers: { "Retry-After": String(Math.ceil(rateLimit.resetIn / 1000)) } }
      );
    }

    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return Response.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find admin user by email
    const user = await AdminUser.findOne({
      email: email.toLowerCase().trim(),
    });

    if (!user) {
      return Response.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return Response.json(
        { error: "Your account has been deactivated" },
        { status: 403 }
      );
    }

    const role = user.role ? normalizeAdminRole(user.role) : DEFAULT_ADMIN_ROLE;
    if (!role) {
      return Response.json(
        { error: "Your account does not have admin access" },
        { status: 403 }
      );
    }

    // Check password (Google-only users won't have a password)
    if (!user.password) {
      return Response.json(
        { error: "This account uses Google sign-in. Please use the Google button." },
        { status: 400 }
      );
    }

    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      return Response.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Update last login and ensure canonical role is persisted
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

    return Response.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role,
      },
    });
  } catch (error: any) {
    console.error("Login error:", error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
