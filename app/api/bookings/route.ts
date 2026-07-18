import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Notification from "@/models/Notification";
import Service from "@/models/Service";
import { sendCustomerConfirmationEmail, sendAdminNotificationEmail } from "@/lib/email";
import { getServiceUrlSlug } from "@/lib/format";
import { buildBookingWhatsAppUrl } from "@/lib/whatsapp";
import { getSiteConfig } from "@/lib/data-fetchers";

export async function POST(req: NextRequest) {
  try {
    // Parse body safely
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid request body" },
        { status: 400 }
      );
    }

    const {
      customerName,
      customerPhone,
      customerEmail,
      customerAddress,
      bookingDate,
      bookingTime,
      message,
      serviceId,
      serviceUrl,
    } = body;

    // ── Validation ──────────────────────────────────────
    const errors: string[] = [];
    if (!customerName?.trim()) errors.push("Name is required");
    if (!customerPhone?.trim()) errors.push("Phone number is required");
    if (!customerEmail?.trim()) errors.push("Email is required");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) errors.push("Invalid email format");
    if (!bookingDate) errors.push("Booking date is required");
    if (!bookingTime) errors.push("Booking time is required");
    if (!serviceId) errors.push("Service ID is required");

    // Date must be at least 2 days from today (server-side enforcement)
    if (bookingDate) {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() + 2);
      minDate.setHours(0, 0, 0, 0);
      const selectedDate = new Date(bookingDate);
      if (selectedDate < minDate) {
        errors.push("Booking date must be at least 2 days from today");
      }
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, message: errors.join(". ") },
        { status: 400 }
      );
    }

    // ── Connect to DB ────────────────────────────────────
    await dbConnect();

    // ── Fetch the actual service from DB ─────────────────
    // We do NOT trust the frontend serviceName / price — we fetch it
    // from the database to create a tamper-proof snapshot.
    const service = await Service.findById(serviceId).lean();

    if (!service) {
      return NextResponse.json(
        { success: false, message: "Service not found. It may have been removed." },
        { status: 404 }
      );
    }

    if (!service.isActive) {
      return NextResponse.json(
        { success: false, message: "This service is currently unavailable for booking." },
        { status: 400 }
      );
    }

    // ── Build service snapshot (frozen at booking time) ───
    const serviceSnapshot = {
      title: service.title,
      slug: service.slug,
      shortId: service.shortId,
      imageUrl: service.imageUrl || "",
      priceActual: service.priceActual,
      priceDiscounted: service.priceDiscounted,
      category: Array.isArray(service.category) ? service.category : [service.category],
      location: service.location || "",
      duration: service.duration || "",
      features: service.features || [],
    };

    // ── Save to Database ─────────────────────────────────
    const newBooking = await Booking.create({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      customerAddress: customerAddress?.trim() || "",
      bookingDate,
      bookingTime,
      message: message?.trim() || "",
      serviceId,
      serviceName: service.title,
      serviceSnapshot,
      status: "Pending",
    });

    // ── Fire-and-forget emails ───────────────────────────
    const adminUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const serviceUrlSlug = getServiceUrlSlug(service);
    const resolvedServiceUrl = serviceUrl || `${adminUrl}/services/${serviceUrlSlug}`;

    // ── Build WhatsApp URL ───────────────────────────────
    let siteConfig: any = null;
    try { siteConfig = await getSiteConfig(); } catch {}

    const whatsappUrl = buildBookingWhatsAppUrl({
      config: siteConfig,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      customerAddress: customerAddress?.trim(),
      serviceName: service.title,
      bookingDate,
      bookingTime,
      message: message?.trim(),
      bookingId: newBooking._id.toString(),
      adminUrl,
    });

    // ── Create admin notification ────────────────────────
    Notification.create({
      type: "booking",
      title: `New Booking: ${service.title}`,
      subtitle: `${customerName.trim()} · ${new Date(bookingDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`,
      data: {
        bookingId: newBooking._id.toString(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim().toLowerCase(),
        customerAddress: customerAddress?.trim() || "",
        serviceName: service.title,
        bookingDate,
        bookingTime,
        message: message?.trim() || "",
        adminUrl: `${adminUrl}/admin/bookings/${newBooking._id}`,
      },
      whatsappUrl,
    }).catch((e: any) => console.error("[booking] Notification create failed:", e));

    Promise.all([
      sendCustomerConfirmationEmail(
        customerEmail.trim().toLowerCase(),
        customerName.trim(),
        service.title,
        resolvedServiceUrl,
        bookingDate,
        bookingTime
      ),
      sendAdminNotificationEmail(
        customerName.trim(),
        customerPhone.trim(),
        customerEmail.trim().toLowerCase(),
        service.title,
        bookingDate,
        bookingTime,
        message?.trim() || "",
        newBooking._id.toString(),
        adminUrl
      ),
    ]).catch((error) => {
      console.error("Background email send failed:", error);
    });

    return NextResponse.json(
      { success: true, bookingId: newBooking._id, whatsappUrl },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error processing booking:", error);

    // Mongoose validation error
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e: any) => e.message);
      return NextResponse.json(
        { success: false, message: messages.join(". ") },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }
}
