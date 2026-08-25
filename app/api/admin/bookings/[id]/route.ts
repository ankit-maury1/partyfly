import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import { getSession } from "@/lib/auth";
import { sendCustomerBookingConfirmedEmail } from "@/lib/email";
import { getServiceUrlSlug } from "@/lib/format";
import { getSiteConfig } from "@/lib/data-fetchers";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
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
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    await dbConnect();

    const existingBooking = await Booking.findById(id).lean();
    if (!existingBooking) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const updated = await Booking.findByIdAndUpdate(id, body, { new: true });
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // If status transitioned to "Confirmed", notify the customer via email
    if (body.status === "Confirmed" && existingBooking.status !== "Confirmed") {
      (async () => {
        try {
          let siteConfig: any = null;
          try { siteConfig = await getSiteConfig(); } catch { }

          const adminUrl = process.env.NEXT_PUBLIC_APP_URL || "https://partyfly.in";
          const serviceSlug = getServiceUrlSlug(
            updated.serviceSnapshot || { slug: updated.serviceName, shortId: "" }
          );
          const resolvedServiceUrl = `${adminUrl}/services/${serviceSlug}`;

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
            contactPhone: siteConfig?.contact?.phone || "+91 83182 38708",
            contactWhatsapp: siteConfig?.contact?.whatsapp?.number || "918318238708",
          });
        } catch (emailErr) {
          console.error("[admin-booking-update] Confirmation email error:", emailErr);
        }
      })();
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
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await dbConnect();
    await Booking.findByIdAndDelete(id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
