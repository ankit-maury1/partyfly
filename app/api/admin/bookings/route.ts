import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { DELETE_ALLOWED_ROLES } from "@/lib/roles";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!hasAdminAccess(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const tab = searchParams.get("tab") || "active";
    const status = searchParams.get("status");

    const query: any = {};
    if (tab === "deleted" || status === "Deleted") {
      query.isDeleted = true;
    } else {
      query.isDeleted = { $ne: true };
      if (status && status !== "All") {
        query.status = status;
      }
    }

    const [bookings, totalActive, pending, confirmed, cancelled, deleted] =
      await Promise.all([
        Booking.find(query).sort(tab === "deleted" ? { deletedAt: -1 } : { createdAt: -1 }).lean(),
        Booking.countDocuments({ isDeleted: { $ne: true } }),
        Booking.countDocuments({ isDeleted: { $ne: true }, status: "Pending" }),
        Booking.countDocuments({ isDeleted: { $ne: true }, status: "Confirmed" }),
        Booking.countDocuments({ isDeleted: { $ne: true }, status: "Cancelled" }),
        Booking.countDocuments({ isDeleted: true }),
      ]);

    return NextResponse.json(
      {
        bookings,
        stats: {
          total: totalActive,
          pending,
          confirmed,
          cancelled,
          deleted,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ── DELETE /api/admin/bookings (Empty Recycle Bin) ────────
export async function DELETE(req: NextRequest) {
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

    const { searchParams } = new URL(req.url);
    if (searchParams.get("action") === "empty-recycle-bin") {
      await dbConnect();
      const res = await Booking.deleteMany({ isDeleted: true });
      return NextResponse.json(
        { success: true, deletedCount: res.deletedCount, message: "Recycle bin emptied successfully" },
        { status: 200 }
      );
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

