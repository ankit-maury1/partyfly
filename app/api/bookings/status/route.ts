import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";

const REFERENCE_RE = /^PF-[A-F0-9]{10}$/;

export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference")?.trim().toUpperCase();

  if (!reference || !REFERENCE_RE.test(reference)) {
    return NextResponse.json(
      { success: false, message: "Enter a valid booking reference." },
      { status: 400 }
    );
  }

  try {
    await dbConnect();
    const booking = await Booking.findOne({ bookingReference: reference, isDeleted: false })
      .select("bookingReference serviceName bookingDate status createdAt -_id")
      .lean();

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "We could not find a booking with that reference." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      booking: {
        reference: booking.bookingReference,
        serviceName: booking.serviceName,
        bookingDate: booking.bookingDate,
        status: booking.status,
        submittedAt: booking.createdAt,
      },
    });
  } catch (error) {
    console.error("[booking-status] Lookup failed:", error);
    return NextResponse.json(
      { success: false, message: "Booking status is temporarily unavailable." },
      { status: 500 }
    );
  }
}
