import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  sendContactThankYouEmail,
  sendContactAdminNotification,
} from "@/lib/email";
import { buildContactWhatsAppUrl } from "@/lib/whatsapp";
import { getSiteConfig } from "@/lib/data-fetchers";
import { formatPhoneDisplay } from "@/lib/phone";
import dbConnect from "@/lib/mongodb";
import Notification from "@/models/Notification";
import AdminUser from "@/models/AdminUser";
import { ADMIN_ROLES } from "@/lib/roles";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// ── Validation helpers ───────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s\-]{7,15}$/;

function sanitize(val: unknown, maxLen = 500): string {
  if (typeof val !== "string") return "";
  return val.trim().substring(0, maxLen).replace(/<[^>]*>/g, "");
}

// ── POST /api/contact ────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    // 1. Rate limit: 5 submissions per 15 min per IP
    const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  const rl = checkRateLimit(`contact:${ip}`, {
    windowMs: 15 * 60_000,
    maxAttempts: 5,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, message: "Too many submissions. Please try again later." },
      { status: 429 }
    );
  }

  // 2. Parse body
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request body." },
      { status: 400 }
    );
  }

  // 3. Extract & sanitize
  const name = sanitize(body.name, 100);
  const email = sanitize(body.email, 200);
  const phone = sanitize(body.phone, 20);
  const category = sanitize(body.category, 100);
  const eventDate = sanitize(body.eventDate, 20);
  const address = sanitize(body.address, 300);
  const message = sanitize(body.message, 1000);

  // 4. Validate required fields
  const errors: Record<string, string> = {};
  if (!name) errors.name = "Name is required";
  if (!email) errors.email = "Email is required";
  else if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address";
  if (!phone) errors.phone = "Phone number is required";
  else if (!PHONE_RE.test(phone)) errors.phone = "Enter a valid phone number";
  if (!message) errors.message = "Message is required";

  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { success: false, message: "Validation failed", errors },
      { status: 422 }
    );
  }

  const normalizedPhone = formatPhoneDisplay(phone);

  // 5. Build WhatsApp URL (before any async work)
  let siteConfig: any = null;
  try { siteConfig = await getSiteConfig(); } catch {}

  const whatsappUrl = buildContactWhatsAppUrl({
    config: siteConfig,
    customerName: name,
    customerPhone: normalizedPhone,
    customerEmail: email,
    customerAddress: address,
    category,
    eventDate,
    message,
  });

  // 6. Save notification to DB + send emails
  try {
    await dbConnect();

    // Fetch active admin emails with fallback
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
      console.error("[contact] Error fetching admin emails:", e);
    }

    const fallbackEmail = process.env.EMAIL_SERVER_USER || process.env.ADMIN_EMAIL;
    if (fallbackEmail && !adminEmails.includes(fallbackEmail)) {
      adminEmails.push(fallbackEmail);
    }

    // Fire all async tasks in parallel — await settlement before returning
    await Promise.allSettled([
      // Save notification for admin app
      Notification.create({
        type: "contact",
        title: `New Contact: ${name}`,
        subtitle: `${category || "General Enquiry"} ${eventDate ? "· " + new Date(eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : ""}`.trim(),
        data: {
          customerName: name,
          customerPhone: normalizedPhone,
          customerEmail: email,
          customerAddress: address,
          category,
          eventDate,
          message,
        },
        whatsappUrl,
      }),
      // Thank-you email to customer
      sendContactThankYouEmail(email, name, category, eventDate, message),
      // Admin notification email to all active admins
      sendContactAdminNotification({
        adminEmails,
        customerName: name,
        customerEmail: email,
        customerPhone: normalizedPhone,
        category,
        eventDate,
        address,
        message,
      }),
    ]);
  } catch (err) {
    console.error("[contact] Async task error:", err);
  }

    // 7. Return success + WhatsApp URL (client will redirect)
    return NextResponse.json({ success: true, message: "Message received!", whatsappUrl });
  } catch (error) {
    console.error("[contact] Global error:", error);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
