import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Notification from "@/models/Notification";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { DELETE_ALLOWED_ROLES } from "@/lib/roles";

export const dynamic = "force-dynamic";

// ── PATCH /api/admin/notifications/[id] ─────────────────
// Mark a single notification as read.
export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!hasAdminAccess(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const resolvedParams = await params;
    const id = resolvedParams.id;
    await dbConnect();
    await Notification.findByIdAndUpdate(id, { $set: { isRead: true } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[notifications] PATCH single error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

// ── DELETE /api/admin/notifications/[id] ─────────────────
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!hasAdminAccess(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasAdminAccess(session, DELETE_ALLOWED_ROLES)) {
      return NextResponse.json(
        { error: "Forbidden. Reviewer account cannot delete any data." },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const id = resolvedParams.id;
    await dbConnect();
    await Notification.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[notifications] DELETE error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
