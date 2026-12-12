import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Notification from "@/models/Notification";
import Service from "@/models/Service";
import AdminUser from "@/models/AdminUser";
import { ADMIN_ROLES } from "@/lib/roles";
import {
  sendCustomerBookingReceivedEmail,
  sendAdminNotificationEmail,
} from "@/lib/email";
import { getServiceUrlSlug } from "@/lib/format";
import { buildBookingWhatsAppUrl } from "@/lib/whatsapp";
import { getSiteConfig } from "@/lib/data-fetchers";
import { formatPhoneDisplay, formatWhatsAppNumber } from "@/lib/phone";
import { sendAdminBookingPushNotification } from "@/lib/firebase-admin";
import { checkRateLimit } from "@/lib/rate-limit";
import { resolveSecureBaseUrl } from "@/lib/secure-url";
import crypto from "node:crypto";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rateLimit = checkRateLimit(`booking:${ip}`, {
      windowMs: 15 * 60_000,
      maxAttempts: 5,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, message: "Too many booking attempts. Please try again later." },
        { status: 429 }
      );
    }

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
    if (!customerAddress?.trim()) errors.push("Event address is required");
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
    const service = await Service.findById(serviceId)
      .select("title slug shortId imageUrl priceActual priceDiscounted category location duration features isActive")
      .lean();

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
    const normalizedCustomerPhone = formatPhoneDisplay(customerPhone);
    const bookingReference = `PF-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    const newBooking = await Booking.create({
      bookingReference,
      customerName: customerName.trim(),
      customerPhone: normalizedCustomerPhone,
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

    // ── Fetch site config & build public service URL ──────
    let siteConfig: any = null;
    try { siteConfig = await getSiteConfig(); } catch { }

    const adminUrl = resolveSecureBaseUrl(
      process.env.NEXT_APP_URL,
      "NEXT_APP_URL"
    );
    const serviceUrlSlug = getServiceUrlSlug(service);
    const resolvedServiceUrl = serviceUrl || `${adminUrl}/services/${serviceUrlSlug}`;

    // ── Build WhatsApp URL with Pricing & Public Link ────
    const whatsappUrl = buildBookingWhatsAppUrl({
      config: siteConfig,
      customerName: customerName.trim(),
      customerPhone: normalizedCustomerPhone,
      customerEmail: customerEmail.trim().toLowerCase(),
      customerAddress: customerAddress?.trim(),
      serviceName: service.title,
      serviceUrl: resolvedServiceUrl,
      priceDiscounted: service.priceDiscounted,
      priceActual: service.priceActual,
      bookingDate,
      bookingTime,
      message: message?.trim(),
      bookingId: newBooking._id.toString(),
    });

    // ── Fetch all active Admin user emails ───────────────
    let adminEmails: string[] = [];
    try {
      const admins = await AdminUser.find({
        isActive: true,
        $or: [{ role: { $in: ADMIN_ROLES } }, { role: { $exists: false } }],
      })
        .select("email")
        .lean();
      adminEmails = admins.map((a: any) => a.email).filter(Boolean);
    } catch (e) {
      console.error("[booking] Error fetching admin emails:", e);
    }

    const fallbackEmail = process.env.EMAIL_SERVER_USER || process.env.ADMIN_EMAIL;
    if (fallbackEmail && !adminEmails.includes(fallbackEmail)) {
      adminEmails.push(fallbackEmail);
    }

    // ── Create admin notification in database ────────────
    Notification.create({
      type: "booking",
      title: `New Booking: ${service.title}`,
      subtitle: `${customerName.trim()} · ${new Date(bookingDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`,
      data: {
        bookingId: newBooking._id.toString(),
        customerName: customerName.trim(),
        customerPhone: normalizedCustomerPhone,
        customerEmail: customerEmail.trim().toLowerCase(),
        customerAddress: customerAddress?.trim() || "",
        serviceName: service.title,
        serviceUrl: resolvedServiceUrl,
        priceDiscounted: service.priceDiscounted,
        priceActual: service.priceActual,
        bookingDate,
        bookingTime,
        message: message?.trim() || "",
        adminUrl: `${adminUrl}/admin/bookings/${newBooking._id}`,
      },
      whatsappUrl,
    }).catch((e: any) => console.error("[booking] Notification create failed:", e));

    // ── Realtime FCM High-Priority Push Alert to Admins ──
    sendAdminBookingPushNotification({
      bookingId: newBooking._id.toString(),
      customerName: customerName.trim(),
      customerPhone: normalizedCustomerPhone,
      serviceName: service.title,
      price: service.priceDiscounted || service.priceActual || 0,
      bookingDate,
      bookingTime,
    }).catch((e: any) =>
      console.error("[booking] Admin FCM Push dispatch error:", e)
    );

    // ── Send emails reliably before responding ───────────
    try {
      const emailResults = await Promise.allSettled([
        sendCustomerBookingReceivedEmail({
          email: customerEmail.trim().toLowerCase(),
          customerName: customerName.trim(),
          customerPhone: normalizedCustomerPhone,
          customerAddress: customerAddress?.trim(),
          serviceName: service.title,
          serviceUrl: resolvedServiceUrl,
          date: bookingDate,
          time: bookingTime,
          priceDiscounted: service.priceDiscounted,
          priceActual: service.priceActual,
          message: message?.trim(),
          contactPhone: formatPhoneDisplay(siteConfig?.contact?.phone || siteConfig?.contact?.whatsapp?.displayNumber),
          contactWhatsapp: formatWhatsAppNumber(siteConfig?.contact?.whatsapp?.number || siteConfig?.contact?.phone),
        }),
        sendAdminNotificationEmail({
          adminEmails,
          customerName: customerName.trim(),
          customerPhone: normalizedCustomerPhone,
          customerEmail: customerEmail.trim().toLowerCase(),
          customerAddress: customerAddress?.trim(),
          serviceName: service.title,
          serviceUrl: resolvedServiceUrl,
          serviceImage: service.imageUrl,
          serviceCategory: service.category,
          priceDiscounted: service.priceDiscounted,
          priceActual: service.priceActual,
          date: bookingDate,
          time: bookingTime,
          message: message?.trim() || "",
          bookingId: newBooking._id.toString(),
          adminUrl,
        }),
      ]);
      emailResults.forEach((result, index) => {
        if (result.status === "rejected") {
          console.error(`[booking] ${index === 0 ? "Customer" : "Admin"} email failed:`, result.reason);
        }
      });
    } catch (emailErr) {
      console.error("[booking] Background email send error:", emailErr);
    }

    return NextResponse.json(
      {
        success: true,
        bookingReference: newBooking.bookingReference,
        whatsappUrl,
      },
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
