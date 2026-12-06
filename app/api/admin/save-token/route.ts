import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";
import { getSession, hasAdminAccess, verifyJWT } from "@/lib/auth";

/**
 * Helper to authenticate the admin from either session cookies or Bearer token
 */
async function authenticateAdmin(req: NextRequest) {
  // 1. Try standard cookie session
  let session = await getSession();
  if (hasAdminAccess(session)) return session;

  // 2. Try Authorization header (Bearer token)
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const jwtToken = authHeader.substring(7).trim();
    session = await verifyJWT(jwtToken);
    if (hasAdminAccess(session)) return session;
  }

  return null;
}

/**
 * POST /api/admin/save-token
 * Registers an FCM Device Token for the logged-in admin user.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await authenticateAdmin(req);
    if (!session || !session.userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please log in as an admin." },
        { status: 401 }
      );
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const { token, deviceName } = body;

    if (!token || typeof token !== "string" || !token.trim()) {
      return NextResponse.json(
        { success: false, message: "FCM token is required" },
        { status: 400 }
      );
    }

    const cleanToken = token.trim();
    const cleanDeviceName =
      typeof deviceName === "string" && deviceName.trim()
        ? deviceName.trim()
        : "Android Device";

    await dbConnect();

    // 1. Remove this token if it was previously registered anywhere (to avoid duplicates)
    await AdminUser.updateMany(
      {},
      {
        $pull: {
          fcmTokens: { token: cleanToken },
        },
      }
    );

    // 2. Push the token into current admin user's fcmTokens array
    await AdminUser.findByIdAndUpdate(session.userId, {
      $push: {
        fcmTokens: {
          token: cleanToken,
          deviceName: cleanDeviceName,
          updatedAt: new Date(),
        },
      },
    });

    console.log(
      `[Admin FCM] Token successfully registered for Admin ${session.email} (${cleanDeviceName})`
    );

    return NextResponse.json(
      {
        success: true,
        message: "Device token registered successfully",
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Admin FCM] Error saving token:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error saving device token" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/save-token
 * Removes an FCM Device Token when an admin logs out or unregisters their device.
 */
export async function DELETE(req: NextRequest) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const { token } = body;

    if (!token || typeof token !== "string" || !token.trim()) {
      return NextResponse.json(
        { success: false, message: "FCM token is required to unregister" },
        { status: 400 }
      );
    }

    const cleanToken = token.trim();
    await dbConnect();

    // Remove this device token across admins
    const result = await AdminUser.updateMany(
      {},
      {
        $pull: {
          fcmTokens: { token: cleanToken },
        },
      }
    );

    console.log(`[Admin FCM] Token removed on logout/unregister.`);

    return NextResponse.json(
      {
        success: true,
        message: "Device token unregistered successfully",
        modifiedCount: result.modifiedCount,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Admin FCM] Error removing token:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error removing device token" },
      { status: 500 }
    );
  }
}
