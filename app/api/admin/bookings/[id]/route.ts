import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { DELETE_ALLOWED_ROLES } from "@/lib/roles";
import {
  sendCustomerBookingConfirmedEmail,
  sendCustomerBookingCancelledEmail,
} from "@/lib/email";
import { getServiceUrlSlug } from "@/lib/format";
import { resolveSecureBaseUrl } from "@/lib/secure-url";
import { getSiteConfig } from "@/lib/data-fetchers";
import { formatPhoneDisplay, formatWhatsAppNumber } from "@/lib/phone";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!hasAdminAccess(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await dbConnect();
    const booking = await Booking.findById(id);
    if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ booking }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!hasAdminAccess(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    await dbConnect();

    const existingBooking = await Booking.findById(id).lean();
    if (!existingBooking) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Handle Restore from Recycle Bin
    if (body.action === "restore" || body.restore === true) {
      const restored = await Booking.findByIdAndUpdate(
        id,
        { $set: { isDeleted: false, deletedAt: null, deletedBy: null } },
        { new: true }
      );
      return NextResponse.json({ booking: restored, message: "Booking restored successfully" }, { status: 200 });
    }

    const updated = await Booking.findByIdAndUpdate(id, body, { new: true });
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let siteConfig: any = null;
    try { siteConfig = await getSiteConfig(); } catch { }

    const adminUrl = resolveSecureBaseUrl(
      process.env.NEXT_APP_URL,
      "NEXT_APP_URL"
    );
    const serviceSlug = getServiceUrlSlug(
      updated.serviceSnapshot || { slug: updated.serviceName, shortId: "" }
    );
    const resolvedServiceUrl = `${adminUrl}/services/${serviceSlug}`;

    // ── 1. If status transitioned to "Confirmed", notify the customer via email ──
    if (body.status === "Confirmed" && existingBooking.status !== "Confirmed") {
      try {
        await sendCustomerBookingConfirmedEmail({
          email: updated.customerEmail,
          customerName: updated.customerName,
          customerPhone: updated.customerPhone,
          customerAddress: updated.customerAddress,
          serviceName: updated.serviceName,
          serviceUrl: resolvedServiceUrl,
          date: updated.bookingDate,
          time: updated.bookingTime,
          priceDiscounted: updated.serviceSnapshot?.priceDiscounted,
          priceActual: updated.serviceSnapshot?.priceActual,
          message: updated.message,
          contactPhone: formatPhoneDisplay(siteConfig?.contact?.phone || siteConfig?.contact?.whatsapp?.displayNumber),
          contactWhatsapp: formatWhatsAppNumber(siteConfig?.contact?.whatsapp?.number || siteConfig?.contact?.phone),
        });
      } catch (emailErr) {
        console.error("[admin-booking-update] Confirmation email error:", emailErr);
      }
    }

    // ── 2. If status transitioned to "Cancelled", notify customer via email ──────
    if (body.status === "Cancelled" && existingBooking.status !== "Cancelled") {
      try {
        await sendCustomerBookingCancelledEmail({
          email: updated.customerEmail,
          customerName: updated.customerName,
          customerPhone: updated.customerPhone,
          customerAddress: updated.customerAddress,
          serviceName: updated.serviceName,
          serviceUrl: resolvedServiceUrl,
          date: updated.bookingDate,
          time: updated.bookingTime,
          reason: body.cancellationReason || body.reason || updated.cancellationReason,
          contactPhone: formatPhoneDisplay(siteConfig?.contact?.phone || siteConfig?.contact?.whatsapp?.displayNumber),
          contactWhatsapp: formatWhatsAppNumber(siteConfig?.contact?.whatsapp?.number || siteConfig?.contact?.phone),
        });
      } catch (emailErr) {
        console.error("[admin-booking-update] Cancellation email error:", emailErr);
      }
    }

    return NextResponse.json({ booking: updated }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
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

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const permanent = searchParams.get("permanent") === "true";

    await dbConnect();
    const booking = await Booking.findById(id);
    if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

    // ── ENFORCE LOCK: Confirmed bookings with date today or in future cannot be deleted ──
    if (booking.status === "Confirmed" && !booking.isDeleted) {
      const eventDate = new Date(booking.bookingDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (eventDate >= today) {
        return NextResponse.json(
          {
            error:
              "This booking is Confirmed and the event date has not passed yet. Confirmed upcoming bookings are locked and cannot be deleted. Please cancel the booking first if you need to remove it.",
            locked: true,
          },
          { status: 400 }
        );
      }
    }

    // If permanent deletion is explicitly requested or already in recycle bin, hard delete
    if (permanent || booking.isDeleted) {
      await Booking.findByIdAndDelete(id);
      return NextResponse.json(
        { success: true, permanent: true, message: "Booking permanently deleted from recycle bin" },
        { status: 200 }
      );
    }

    // Soft-delete: Move to Recycle Bin
    booking.isDeleted = true;
    booking.deletedAt = new Date();
    booking.deletedBy = session.email || session.name || "Admin";
    await booking.save();

    return NextResponse.json(
      {
        success: true,
        softDeleted: true,
        message: "Booking moved to Recycle Bin. It will auto-purge in 30 days.",
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

