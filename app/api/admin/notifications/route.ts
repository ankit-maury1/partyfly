import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Notification from "@/models/Notification";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// ── GET /api/admin/notifications ─────────────────────────
// Returns unread (or all) notifications, newest first.
// Restricted to authenticated admin sessions.
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const onlyUnread = searchParams.get("unread") === "1";
    const limit = Math.min(Number(searchParams.get("limit") || 20), 50);

    const filter = onlyUnread ? { isRead: false } : {};

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean()
        .exec(),
      Notification.countDocuments({ isRead: false }).exec(),
    ]);

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    console.error("[notifications] GET error:", error);
    return NextResponse.json({ notifications: [], unreadCount: 0 }, { status: 500 });
  }
}

// ── PATCH /api/admin/notifications ───────────────────────
// Mark all notifications as read.
export async function PATCH(_req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    await Notification.updateMany({ isRead: false }, { $set: { isRead: true } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[notifications] PATCH error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
