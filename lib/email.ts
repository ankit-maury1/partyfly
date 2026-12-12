import nodemailer from "nodemailer";
import { getSiteConfig } from "@/lib/data-fetchers";
import { formatPhoneDisplay, formatWhatsAppNumber, formatPhoneTel } from "@/lib/phone";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Lazy-initialized transporter (avoids issues if env vars aren't loaded at module level)
let _transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!_transporter) {
    const host = process.env.EMAIL_SERVER_HOST;
    const port = Number(process.env.EMAIL_SERVER_PORT) || 465;
    const user = process.env.EMAIL_SERVER_USER;
    const pass = process.env.EMAIL_SERVER_PASSWORD;

    if (!host || !user || !pass) {
      console.error("Email configuration missing. Check EMAIL_SERVER_* env vars.");
      return null;
    }

    _transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user, pass },
    });
  }
  return _transporter;
}

// ── 1. Customer: Booking Request Received Email ───────────
export interface CustomerBookingReceivedParams {
  email: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  serviceName: string;
  serviceUrl: string;
  date: string | Date;
  time: string;
  priceDiscounted?: number;
  priceActual?: number;
  message?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
}

export const sendCustomerBookingReceivedEmail = async (
  params: CustomerBookingReceivedParams
) => {
  const transporter = getTransporter();
  if (!transporter) return;

  let dbConfig: any = null;
  try {
    dbConfig = await getSiteConfig();
  } catch (e) {
    console.error("[email] Error loading siteConfig from DB:", e);
  }

  const {
    email,
    customerName,
    customerPhone,
    customerAddress,
    serviceName,
    serviceUrl,
    date,
    time,
    priceDiscounted,
    priceActual,
    message,
    contactPhone = formatPhoneDisplay(dbConfig?.contact?.phone || dbConfig?.contact?.whatsapp?.displayNumber),
    contactWhatsapp = formatWhatsAppNumber(dbConfig?.contact?.whatsapp?.number || dbConfig?.contact?.phone),
  } = params;

  const formattedDate = new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const waCleanPhone = formatWhatsAppNumber(contactWhatsapp);
  const discountPercent =
    priceActual && priceDiscounted && priceActual > priceDiscounted
      ? Math.round(((priceActual - priceDiscounted) / priceActual) * 100)
      : 0;

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: email,
    subject: `Booking request received - ${serviceName} | PartyFly`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #fafafa; color: #1a1a2e;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #d946ef, #ec4899, #f97316); padding: 32px 24px; text-align: center; border-radius: 0 0 24px 24px;">
          <h1 style="color: #fff; font-size: 26px; margin: 0 0 4px 0; font-weight: 900;">PartyFly</h1>
          <p style="color: rgba(255,255,255,0.9); font-size: 13px; margin: 0; font-weight: 500;">Making Every Celebration Magical</p>
        </div>

        <!-- Body -->
        <div style="padding: 32px 24px;">
          <div style="background: #e0f2fe; border-left: 4px solid #0284c7; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px;">
            <p style="margin: 0; font-size: 13px; color: #0369a1; font-weight: 600;">
              Request status: <strong>Received and under review</strong>
            </p>
          </div>

          <h2 style="color: #1a1a2e; font-size: 20px; margin: 0 0 12px 0;">Hi ${customerName},</h2>
          <p style="color: #444; font-size: 14px; line-height: 1.7; margin: 0 0 20px 0;">
            Thank you for choosing PartyFly! We have successfully received your booking request for 
            <a href="${serviceUrl}" target="_blank" style="color: #d946ef; text-decoration: none; font-weight: 700;">${serviceName}</a>.
            Our event specialist will contact you shortly to confirm the setup details.
          </p>

          <!-- Booking Summary Card -->
          <div style="background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; padding: 22px; margin: 0 0 24px 0; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
            <h3 style="color: #d946ef; font-size: 13px; font-weight: 800; margin: 0 0 16px 0; text-transform: uppercase; letter-spacing: 0.8px;">
              Booking request summary
            </h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; width: 110px;">Service</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 700;">
                  <a href="${serviceUrl}" target="_blank" style="color: #d946ef; text-decoration: none;">${serviceName} ↗</a>
                </td>
              </tr>
              ${priceDiscounted != null && priceDiscounted > 0
        ? `<tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Service Price</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 700; border-top: 1px solid #f3f4f6;">
                  <span style="color: #16a34a; font-size: 16px; font-weight: 800;">₹${priceDiscounted.toLocaleString("en-IN")}</span>
                  ${priceActual && priceActual > priceDiscounted
          ? `<span style="color: #9ca3af; text-decoration: line-through; margin-left: 8px; font-size: 13px;">₹${priceActual.toLocaleString("en-IN")}</span>
                         <span style="background: #dcfce7; color: #15803d; font-size: 11px; padding: 2px 6px; border-radius: 4px; font-weight: 700; margin-left: 6px;">${discountPercent}% OFF</span>`
          : ""
        }
                </td>
              </tr>`
        : ""
      }
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Event Date</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600; border-top: 1px solid #f3f4f6;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Preferred Time</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600; border-top: 1px solid #f3f4f6;">${time}</td>
              </tr>
              ${customerAddress
        ? `<tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Event Address</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; border-top: 1px solid #f3f4f6;">${customerAddress}</td>
              </tr>`
        : ""
      }
              ${customerPhone
        ? `<tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Contact Phone</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; border-top: 1px solid #f3f4f6;">${formatPhoneDisplay(customerPhone)}</td>
              </tr>`
        : ""
      }
              ${message
        ? `<tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6; vertical-align: top;">Your Notes</td>
                <td style="padding: 8px 0; color: #374151; font-size: 13px; border-top: 1px solid #f3f4f6; line-height: 1.5;">${message}</td>
              </tr>`
        : ""
      }
            </table>
          </div>

          <!-- Contact Us / Help Card -->
          <div style="background: #fdf2f8; border: 1px solid #fbcfe8; border-radius: 14px; padding: 18px; margin: 0 0 24px 0; text-align: center;">
            <p style="margin: 0 0 12px 0; font-size: 14px; color: #831843; font-weight: 600;">
              Have questions or want instant customisation?
            </p>
            <div style="display: inline-block;">
              <a href="https://wa.me/${waCleanPhone}?text=${encodeURIComponent(`Hi PartyFly! I submitted a booking request for ${serviceName}.`)}" target="_blank" style="display: inline-block; padding: 10px 20px; background: #25D366; color: #fff; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 13px; margin: 4px 6px;">
                💬 Chat on WhatsApp
              </a>
              <a href="${formatPhoneTel(contactPhone)}" style="display: inline-block; padding: 10px 20px; background: #1a1a2e; color: #fff; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 13px; margin: 4px 6px;">
                📞 Call Us
              </a>
            </div>
          </div>

          <!-- View service button -->
          <div style="text-align: center;">
            <a href="${serviceUrl}" target="_blank" style="display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #d946ef, #ec4899); color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 13px;">
              View Service Online →
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb; background: #f3f4f6; border-radius: 0 0 16px 16px;">
          <p style="color: #6b7280; font-size: 12px; margin: 0 0 4px 0;">
            © ${new Date().getFullYear()} PartyFly · Kolkata, West Bengal
          </p>
          <p style="color: #9ca3af; font-size: 11px; margin: 0;">
            Helpline: ${formatPhoneDisplay(contactPhone)} | WhatsApp: ${formatPhoneDisplay(waCleanPhone)}
          </p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending customer booking received email:", error);
  }
};

// Backward-compatible alias for existing callers
export const sendCustomerConfirmationEmail = async (
  email: string,
  customerName: string,
  serviceName: string,
  serviceUrl: string,
  date: string,
  time: string
) => {
  return sendCustomerBookingReceivedEmail({
    email,
    customerName,
    serviceName,
    serviceUrl,
    date,
    time,
  });
};

// ── 2. Admin: Notification Email (Sent to ALL admins) ─────
export interface AdminBookingNotificationParams {
  adminEmails: string | string[];
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress?: string;
  serviceName: string;
  serviceUrl: string;
  serviceImage?: string;
  serviceCategory?: string | string[];
  priceDiscounted?: number;
  priceActual?: number;
  date: string | Date;
  time: string;
  message?: string;
  bookingId: string;
  adminUrl: string;
}

export const sendAdminNotificationEmail = async (
  params: AdminBookingNotificationParams | string,
  ...rest: any[]
) => {
  const transporter = getTransporter();
  if (!transporter) return;

  // Support legacy positional arguments signature
  let p: AdminBookingNotificationParams;
  if (typeof params === "string") {
    p = {
      customerName: params,
      customerPhone: rest[0],
      customerEmail: rest[1],
      serviceName: rest[2],
      date: rest[3],
      time: rest[4],
      message: rest[5],
      bookingId: rest[6],
      adminUrl: rest[7],
      serviceUrl: `${rest[7]}/services`,
      adminEmails: process.env.EMAIL_SERVER_USER || "",
    };
  } else {
    p = params;
  }

  const {
    adminEmails,
    customerName,
    customerPhone,
    customerEmail,
    customerAddress,
    serviceName,
    serviceUrl,
    priceDiscounted,
    priceActual,
    serviceCategory,
    date,
    time,
    message,
    bookingId,
    adminUrl,
  } = p;

  const recipients = Array.isArray(adminEmails)
    ? adminEmails.filter(Boolean).join(", ")
    : adminEmails || process.env.EMAIL_SERVER_USER;

  if (!recipients) {
    console.error("No admin recipients defined for booking email.");
    return;
  }

  const formattedDate = new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const categoryStr = Array.isArray(serviceCategory)
    ? serviceCategory.join(", ")
    : serviceCategory;

  const discountPercent =
    priceActual && priceDiscounted && priceActual > priceDiscounted
      ? Math.round(((priceActual - priceDiscounted) / priceActual) * 100)
      : 0;

  const cleanPhone = formatWhatsAppNumber(customerPhone);

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: recipients,
    subject: `New booking request: ${serviceName} - ${customerName}`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0c0d12; color: #e8e9ed;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #d946ef, #ec4899); padding: 24px; text-align: center;">
          <h1 style="color: #fff; font-size: 20px; margin: 0 0 4px 0; font-weight: 900;">New booking request</h1>
        </div>

        <!-- Body -->
        <div style="padding: 28px 24px;">
          <!-- Customer Details Card -->
          <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 18px; margin: 0 0 18px 0;">
            <h3 style="color: #d946ef; font-size: 12px; font-weight: 800; margin: 0 0 14px 0; text-transform: uppercase; letter-spacing: 1px;">
              Customer details
            </h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px; width: 90px;">Name</td>
                <td style="padding: 6px 0; color: #ffffff; font-size: 14px; font-weight: 700;">${customerName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Phone</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px;">
                  <a href="${formatPhoneTel(customerPhone)}" style="color: #38bdf8; text-decoration: none; font-weight: 600;">${formatPhoneDisplay(customerPhone)}</a>
                  <a href="https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hi ${customerName}, regarding your PartyFly booking for ${serviceName}...`)}" target="_blank" style="margin-left: 10px; color: #4ade80; text-decoration: none; font-size: 12px; font-weight: 600;">
                    WhatsApp
                  </a>
                </td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Email</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px;">
                  <a href="mailto:${customerEmail}" style="color: #d946ef; text-decoration: none;">${customerEmail}</a>
                </td>
              </tr>
              ${customerAddress
        ? `<tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Address</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 13px;">${customerAddress}</td>
              </tr>`
        : ""
      }
            </table>
          </div>

          <!-- Service & Pricing Card -->
          <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 18px; margin: 0 0 18px 0;">
            <h3 style="color: #d946ef; font-size: 12px; font-weight: 800; margin: 0 0 14px 0; text-transform: uppercase; letter-spacing: 1px;">
              Service and pricing
            </h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px; width: 90px;">Service</td>
                <td style="padding: 6px 0; color: #ffffff; font-size: 14px; font-weight: 700;">
                  <a href="${serviceUrl}" target="_blank" style="color: #d946ef; text-decoration: none;">${serviceName} ↗</a>
                </td>
              </tr>
              ${categoryStr
        ? `<tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Category</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 13px;">${categoryStr}</td>
              </tr>`
        : ""
      }
              ${priceDiscounted != null && priceDiscounted > 0
        ? `<tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Pricing</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px; font-weight: 700;">
                  <span style="color: #4ade80; font-size: 16px;">₹${priceDiscounted.toLocaleString("en-IN")}</span>
                  ${priceActual && priceActual > priceDiscounted
          ? `<span style="color: #9ca0b0; text-decoration: line-through; margin-left: 8px; font-size: 13px;">₹${priceActual.toLocaleString("en-IN")}</span>
                         <span style="background: rgba(74,222,128,0.2); color: #4ade80; font-size: 11px; padding: 2px 6px; border-radius: 4px; margin-left: 6px;">${discountPercent}% OFF</span>`
          : ""
        }
                </td>
              </tr>`
        : ""
      }
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Event Date</td>
                <td style="padding: 6px 0; color: #ffffff; font-size: 14px; font-weight: 600;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Time Slot</td>
                <td style="padding: 6px 0; color: #ffffff; font-size: 14px; font-weight: 600;">${time}</td>
              </tr>
            </table>
          </div>

          <!-- Customer Message Card (if any) -->
          ${message
        ? `
          <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 18px; margin: 0 0 18px 0;">
            <h3 style="color: #d946ef; font-size: 12px; font-weight: 800; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">
              Customer message and instructions
            </h3>
            <p style="color: #e8e9ed; font-size: 13px; line-height: 1.6; margin: 0; white-space: pre-wrap;">${message}</p>
          </div>
          `
        : ""
      }

          <!-- Admin CTA -->
          <div style="text-align: center; margin-top: 24px;">
            <a href="${adminUrl}/admin/bookings/${bookingId}" target="_blank" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #d946ef, #ec4899); color: #fff; text-decoration: none; border-radius: 10px; font-weight: 800; font-size: 14px;">
              View & Manage in Admin Panel →
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="padding: 16px 24px; text-align: center; border-top: 1px solid rgba(255,255,255,0.08); background: rgba(0,0,0,0.3);">
          <p style="color: #5f6374; font-size: 11px; margin: 0;">
            PartyFly Admin Notification · Booking ID: ${bookingId}
          </p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending admin booking email:", error);
  }
};

// ── 3. Customer: Booking Confirmed Email (Sent on Admin Confirmation) ─
export interface CustomerBookingConfirmedParams {
  email: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  serviceName: string;
  serviceUrl: string;
  date: string | Date;
  time: string;
  priceDiscounted?: number;
  priceActual?: number;
  message?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
}

export const sendCustomerBookingConfirmedEmail = async (
  params: CustomerBookingConfirmedParams
) => {
  const transporter = getTransporter();
  if (!transporter) return;

  let dbConfig: any = null;
  try {
    dbConfig = await getSiteConfig();
  } catch (e) {
    console.error("[email] Error loading siteConfig from DB:", e);
  }

  const {
    email,
    customerName,
    customerPhone,
    customerAddress,
    serviceName,
    serviceUrl,
    date,
    time,
    priceDiscounted,
    priceActual,
    message,
    contactPhone = formatPhoneDisplay(dbConfig?.contact?.phone || dbConfig?.contact?.whatsapp?.displayNumber),
    contactWhatsapp = formatWhatsAppNumber(dbConfig?.contact?.whatsapp?.number || dbConfig?.contact?.phone),
  } = params;

  const formattedDate = new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const waCleanPhone = formatWhatsAppNumber(contactWhatsapp);
  const discountPercent =
    priceActual && priceDiscounted && priceActual > priceDiscounted
      ? Math.round(((priceActual - priceDiscounted) / priceActual) * 100)
      : 0;

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: email,
    subject: `🎉 Your Booking is Confirmed! – ${serviceName} | PartyFly`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #fafafa; color: #1a1a2e;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #10b981, #059669, #0284c7); padding: 36px 24px; text-align: center; border-radius: 0 0 24px 24px;">
          <div style="display: inline-block; background: rgba(255,255,255,0.2); padding: 6px 16px; border-radius: 20px; color: #fff; font-size: 13px; font-weight: 800; margin-bottom: 8px; letter-spacing: 0.5px;">
            ✅ BOOKING CONFIRMED
          </div>
          <h1 style="color: #fff; font-size: 26px; margin: 0 0 4px 0; font-weight: 900;">PartyFly 🎉</h1>
          <p style="color: rgba(255,255,255,0.9); font-size: 13px; margin: 0;">We're Getting Everything Ready for You!</p>
        </div>

        <!-- Body -->
        <div style="padding: 32px 24px;">
          <h2 style="color: #1a1a2e; font-size: 22px; margin: 0 0 12px 0;">Woohoo, ${customerName}! 🥳</h2>
          <p style="color: #444; font-size: 15px; line-height: 1.7; margin: 0 0 22px 0;">
            Great news! Your booking for 
            <a href="${serviceUrl}" target="_blank" style="color: #059669; text-decoration: none; font-weight: 700;">${serviceName}</a> 
            has been <strong>officially confirmed</strong> by our team. Our event decorators will arrive on schedule to create a magical experience.
          </p>

          <!-- Confirmed Details Card -->
          <div style="background: #ffffff; border: 1px solid #d1fae5; border-radius: 16px; padding: 22px; margin: 0 0 24px 0; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.08);">
            <h3 style="color: #059669; font-size: 13px; font-weight: 800; margin: 0 0 16px 0; text-transform: uppercase; letter-spacing: 0.8px;">
              🎉 Confirmed Event Details
            </h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; width: 110px;">Service</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 700;">
                  <a href="${serviceUrl}" target="_blank" style="color: #059669; text-decoration: none;">${serviceName} ↗</a>
                </td>
              </tr>
              ${priceDiscounted != null && priceDiscounted > 0
        ? `<tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Booking Price</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 700; border-top: 1px solid #f3f4f6;">
                  <span style="color: #16a34a; font-size: 16px; font-weight: 800;">₹${priceDiscounted.toLocaleString("en-IN")}</span>
                  ${priceActual && priceActual > priceDiscounted
          ? `<span style="color: #9ca3af; text-decoration: line-through; margin-left: 8px; font-size: 13px;">₹${priceActual.toLocaleString("en-IN")}</span>
                         <span style="background: #dcfce7; color: #15803d; font-size: 11px; padding: 2px 6px; border-radius: 4px; font-weight: 700; margin-left: 6px;">${discountPercent}% OFF</span>`
          : ""
        }
                </td>
              </tr>`
        : ""
      }
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Event Date</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 700; border-top: 1px solid #f3f4f6;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Setup Time</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 700; border-top: 1px solid #f3f4f6;">${time}</td>
              </tr>
              ${customerAddress
        ? `<tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Venue Address</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; border-top: 1px solid #f3f4f6;">${customerAddress}</td>
              </tr>`
        : ""
      }
              ${customerPhone
        ? `<tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Customer Phone</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; border-top: 1px solid #f3f4f6;">${formatPhoneDisplay(customerPhone)}</td>
              </tr>`
        : ""
      }
              ${message
        ? `<tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6; vertical-align: top;">Your Notes</td>
                <td style="padding: 8px 0; color: #374151; font-size: 13px; border-top: 1px solid #f3f4f6; line-height: 1.5;">${message}</td>
              </tr>`
        : ""
      }
            </table>
          </div>

          <!-- Contact Us Action Card -->
          <div style="background: linear-gradient(135deg, #ecfdf5, #f0fdf4); border: 1px solid #a7f3d0; border-radius: 16px; padding: 22px; margin: 0 0 24px 0; text-align: center;">
            <h3 style="color: #065f46; font-size: 15px; font-weight: 800; margin: 0 0 6px 0;">
              Need to coordinate or have special requests?
            </h3>
            <p style="color: #047857; font-size: 13px; margin: 0 0 16px 0;">
              Feel free to call or WhatsApp us anytime before the event!
            </p>
            <div>
              <a href="https://wa.me/${waCleanPhone}?text=${encodeURIComponent(`Hi PartyFly! I am reaching out regarding my confirmed booking for ${serviceName}.`)}" target="_blank" style="display: inline-block; padding: 12px 24px; background: #25D366; color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 14px; margin: 4px 6px; box-shadow: 0 2px 8px rgba(37, 211, 102, 0.3);">
                💬 Chat on WhatsApp
              </a>
              <a href="${formatPhoneTel(contactPhone)}" style="display: inline-block; padding: 12px 24px; background: #1a1a2e; color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 14px; margin: 4px 6px;">
                📞 Call Us (${contactPhone})
              </a>
            </div>
          </div>

          <!-- Public Service Details Link -->
          <div style="text-align: center;">
            <a href="${serviceUrl}" target="_blank" style="display: inline-block; padding: 12px 28px; background: #f3f4f6; color: #374151; text-decoration: none; border: 1px solid #d1d5db; border-radius: 10px; font-weight: 700; font-size: 13px;">
              View Service Page Online →
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb; background: #f3f4f6; border-radius: 0 0 16px 16px;">
          <p style="color: #6b7280; font-size: 12px; margin: 0 0 4px 0;">
            © ${new Date().getFullYear()} PartyFly · Kolkata, West Bengal
          </p>
          <p style="color: #9ca3af; font-size: 11px; margin: 0;">
            Helpline: ${formatPhoneDisplay(contactPhone)} | WhatsApp: ${formatPhoneDisplay(waCleanPhone)}
          </p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending customer booking confirmed email:", error);
  }
};

// ── 4. Customer: Booking Cancelled / Rejected Email ──────
export interface CustomerBookingCancelledParams {
  email: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  serviceName: string;
  serviceUrl: string;
  date: string | Date;
  time: string;
  reason?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
}

export const sendCustomerBookingCancelledEmail = async (
  params: CustomerBookingCancelledParams
) => {
  const transporter = getTransporter();
  if (!transporter) return;

  let dbConfig: any = null;
  try {
    dbConfig = await getSiteConfig();
  } catch (e) {
    console.error("[email] Error loading siteConfig from DB:", e);
  }

  const {
    email,
    customerName,
    serviceName,
    serviceUrl,
    date,
    time,
    reason,
    contactPhone = formatPhoneDisplay(dbConfig?.contact?.phone || dbConfig?.contact?.whatsapp?.displayNumber),
    contactWhatsapp = formatWhatsAppNumber(dbConfig?.contact?.whatsapp?.number || dbConfig?.contact?.phone),
  } = params;

  const formattedDate = new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const waCleanPhone = formatWhatsAppNumber(contactWhatsapp);

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: email,
    subject: `Booking Request Update: ${serviceName} – PartyFly`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #fafafa; color: #1a1a2e;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #ef4444, #dc2626, #b91c1c); padding: 36px 24px; text-align: center; border-radius: 0 0 24px 24px;">
          <div style="display: inline-block; background: rgba(255,255,255,0.2); padding: 6px 16px; border-radius: 20px; color: #fff; font-size: 13px; font-weight: 800; margin-bottom: 8px; letter-spacing: 0.5px;">
            ⚠️ BOOKING CANCELLED
          </div>
          <h1 style="color: #fff; font-size: 26px; margin: 0 0 4px 0; font-weight: 900;">PartyFly 🎉</h1>
          <p style="color: rgba(255,255,255,0.9); font-size: 13px; margin: 0;">Making Every Celebration Magical</p>
        </div>

        <!-- Body -->
        <div style="padding: 32px 24px;">
          <h2 style="color: #1a1a2e; font-size: 20px; margin: 0 0 12px 0;">Hello ${customerName},</h2>
          <p style="color: #444; font-size: 15px; line-height: 1.7; margin: 0 0 20px 0;">
            We are writing to update you regarding your booking request for 
            <a href="${serviceUrl}" target="_blank" style="color: #ef4444; text-decoration: none; font-weight: 700;">${serviceName}</a>.
            Unfortunately, this booking has been <strong>cancelled</strong>.
          </p>

          ${reason ? `
          <!-- Reason Box -->
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-left: 4px solid #ef4444; border-radius: 10px; padding: 16px; margin: 0 0 24px 0;">
            <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 800; color: #991b1b; text-transform: uppercase; letter-spacing: 0.5px;">
              Reason / Team Note:
            </p>
            <p style="margin: 0; font-size: 14px; color: #7f1d1d; line-height: 1.6;">${reason}</p>
          </div>
          ` : ""}

          <!-- Details Card -->
          <div style="background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; padding: 22px; margin: 0 0 24px 0; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
            <h3 style="color: #6b7280; font-size: 13px; font-weight: 800; margin: 0 0 16px 0; text-transform: uppercase; letter-spacing: 0.8px;">
              📋 Cancelled Booking Details
            </h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; width: 110px;">Service</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 700;">${serviceName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Event Date</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600; border-top: 1px solid #f3f4f6;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px; border-top: 1px solid #f3f4f6;">Time Slot</td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600; border-top: 1px solid #f3f4f6;">${time}</td>
              </tr>
            </table>
          </div>

          <!-- Alternative Support Card -->
          <div style="background: #fdf2f8; border: 1px solid #fbcfe8; border-radius: 16px; padding: 22px; margin: 0 0 24px 0; text-align: center;">
            <h3 style="color: #831843; font-size: 15px; font-weight: 800; margin: 0 0 6px 0;">
              Want to reschedule or choose an alternative theme?
            </h3>
            <p style="color: #9d174d; font-size: 13px; margin: 0 0 16px 0;">
              Our event specialists are ready to help you find an alternative setup or available date right away!
            </p>
            <div>
              <a href="https://wa.me/${waCleanPhone}?text=${encodeURIComponent(`Hi PartyFly! My booking for ${serviceName} was cancelled. I would like to check alternative dates or services.`)}" target="_blank" style="display: inline-block; padding: 12px 24px; background: #25D366; color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 14px; margin: 4px 6px;">
                💬 WhatsApp Support
              </a>
              <a href="${formatPhoneTel(contactPhone)}" style="display: inline-block; padding: 12px 24px; background: #1a1a2e; color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 14px; margin: 4px 6px;">
                📞 Call Us (${contactPhone})
              </a>
            </div>
          </div>

          <!-- Explore other services -->
          <div style="text-align: center;">
            <a href="https://partyfly.in/services" target="_blank" style="display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #d946ef, #ec4899); color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 13px;">
              Explore More Decoration Services →
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb; background: #f3f4f6; border-radius: 0 0 16px 16px;">
          <p style="color: #6b7280; font-size: 12px; margin: 0 0 4px 0;">
            © ${new Date().getFullYear()} PartyFly · Kolkata, West Bengal
          </p>
          <p style="color: #9ca3af; font-size: 11px; margin: 0;">
            Helpline: ${formatPhoneDisplay(contactPhone)} | WhatsApp: ${formatPhoneDisplay(waCleanPhone)}
          </p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending customer booking cancelled email:", error);
  }
};

// ── Contact Form: Thank-You Email to Customer ────────────
export const sendContactThankYouEmail = async (
  email: string,
  customerName: string,
  category: string,
  eventDate: string,
  message: string
) => {
  const transporter = getTransporter();
  if (!transporter) return;

  const formattedDate = eventDate
    ? new Date(eventDate).toLocaleDateString("en-IN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    : "To be confirmed";

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: email,
    subject: `Thank You for Reaching Out ✨ | PartyFly`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#fafafa;">
        <!-- Header -->
        <div style="background:linear-gradient(135deg,#d946ef,#ec4899,#f97316);padding:32px 24px;text-align:center;border-radius:0 0 24px 24px;">
          <h1 style="color:#fff;font-size:26px;margin:0 0 4px 0;font-weight:900;">PartyFly 🎉</h1>
          <p style="color:rgba(255,255,255,0.85);font-size:13px;margin:0;">Making Every Celebration Magical</p>
        </div>

        <!-- Body -->
        <div style="padding:32px 24px;">
          <h2 style="color:#1a1a2e;font-size:22px;margin:0 0 16px 0;">Hi ${customerName}! 👋</h2>
          <p style="color:#444;font-size:15px;line-height:1.7;margin:0 0 20px 0;">
            Thank you for getting in touch with us! We've received your message and our team will reach out to you
            <strong>within 24 hours</strong> to discuss your celebration.
          </p>

          <!-- Details Card -->
          <div style="background:#fff;border:1px solid #f0e0f0;border-radius:16px;padding:20px;margin:0 0 24px 0;">
            <h3 style="color:#1a1a2e;font-size:13px;font-weight:700;margin:0 0 14px 0;text-transform:uppercase;letter-spacing:0.5px;">
              📋 Your Request Summary
            </h3>
            <table style="width:100%;border-collapse:collapse;">
              <tr>
                <td style="padding:8px 0;color:#888;font-size:13px;width:120px;">Occasion</td>
                <td style="padding:8px 0;color:#1a1a2e;font-size:14px;font-weight:600;">${category || "Not specified"}</td>
              </tr>
              ${eventDate ? `<tr>
                <td style="padding:8px 0;color:#888;font-size:13px;border-top:1px solid #f5f5f5;">Event Date</td>
                <td style="padding:8px 0;color:#1a1a2e;font-size:14px;font-weight:600;border-top:1px solid #f5f5f5;">${formattedDate}</td>
              </tr>` : ""}
              ${message ? `<tr>
                <td style="padding:8px 0;color:#888;font-size:13px;border-top:1px solid #f5f5f5;vertical-align:top;">Message</td>
                <td style="padding:8px 0;color:#1a1a2e;font-size:14px;border-top:1px solid #f5f5f5;">${message}</td>
              </tr>` : ""}
            </table>
          </div>

          <p style="color:#666;font-size:14px;line-height:1.6;margin:0 0 24px 0;">
            In the meantime, feel free to explore our services or reach out to us directly on WhatsApp for a faster response!
          </p>

          <!-- CTA -->
          <div style="text-align:center;">
            <a href="https://partyfly.in/services" target="_blank"
              style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#d946ef,#ec4899);color:#fff;text-decoration:none;border-radius:10px;font-weight:700;font-size:14px;">
              Explore Our Services →
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="padding:20px 24px;text-align:center;border-top:1px solid #f0f0f0;">
          <p style="color:#aaa;font-size:12px;margin:0;">
            © ${new Date().getFullYear()} PartyFly · Kolkata, West Bengal, India
          </p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending contact thank-you email:", error);
  }
};

// ── Contact Form: Admin Notification ────────────────────
export const sendContactAdminNotification = async (params: {
  adminEmails?: string | string[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  category: string;
  eventDate: string;
  address: string;
  message: string;
}) => {
  const transporter = getTransporter();
  if (!transporter) return;

  const recipients = Array.isArray(params.adminEmails)
    ? params.adminEmails.filter(Boolean).join(", ")
    : params.adminEmails || process.env.EMAIL_SERVER_USER;

  if (!recipients) {
    console.error("No admin recipients defined for contact notification email.");
    return;
  }

  const formattedDate = params.eventDate
    ? new Date(params.eventDate).toLocaleDateString("en-IN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    : "Not specified";

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: recipients,
    subject: `📬 New Contact Enquiry: ${params.customerName} — ${params.category || "General Enquiry"}`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#0c0d12;color:#e8e9ed;">
        <!-- Header -->
        <div style="background:linear-gradient(135deg,#d946ef,#ec4899);padding:24px;text-align:center;">
          <h1 style="color:#fff;font-size:18px;margin:0;font-weight:800;">📬 New Contact Form Submission</h1>
        </div>

        <!-- Body -->
        <div style="padding:28px 24px;">
          <!-- Customer Details -->
          <div style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:18px;margin:0 0 18px 0;">
            <h3 style="color:#d946ef;font-size:12px;font-weight:700;margin:0 0 12px 0;text-transform:uppercase;letter-spacing:1px;">Customer Details</h3>
            <table style="width:100%;border-collapse:collapse;">
              <tr>
                <td style="padding:6px 0;color:#9ca0b0;font-size:13px;width:100px;">Name</td>
                <td style="padding:6px 0;color:#e8e9ed;font-size:14px;font-weight:600;">${params.customerName}</td>
              </tr>
              <tr>
                <td style="padding:6px 0;color:#9ca0b0;font-size:13px;">Phone</td>
                <td style="padding:6px 0;color:#e8e9ed;font-size:14px;">
                  <a href="${formatPhoneTel(params.customerPhone)}" style="color:#d946ef;text-decoration:none;">${formatPhoneDisplay(params.customerPhone)}</a>
                  <a href="https://wa.me/${formatWhatsAppNumber(params.customerPhone)}?text=${encodeURIComponent(`Hi ${params.customerName}, regarding your PartyFly enquiry...`)}" target="_blank" style="margin-left: 10px; color: #4ade80; text-decoration: none; font-size: 12px; font-weight: 600;">WhatsApp</a>
                </td>
              </tr>
              <tr>
                <td style="padding:6px 0;color:#9ca0b0;font-size:13px;">Email</td>
                <td style="padding:6px 0;color:#e8e9ed;font-size:14px;">
                  <a href="mailto:${params.customerEmail}" style="color:#d946ef;text-decoration:none;">${params.customerEmail}</a>
                </td>
              </tr>
              ${params.address ? `<tr>
                <td style="padding:6px 0;color:#9ca0b0;font-size:13px;">Address</td>
                <td style="padding:6px 0;color:#e8e9ed;font-size:14px;">${params.address}</td>
              </tr>` : ""}
            </table>
          </div>

          <!-- Event Details -->
          <div style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:18px;margin:0 0 18px 0;">
            <h3 style="color:#d946ef;font-size:12px;font-weight:700;margin:0 0 12px 0;text-transform:uppercase;letter-spacing:1px;">Event Details</h3>
            <table style="width:100%;border-collapse:collapse;">
              <tr>
                <td style="padding:6px 0;color:#9ca0b0;font-size:13px;width:100px;">Occasion</td>
                <td style="padding:6px 0;color:#e8e9ed;font-size:14px;font-weight:600;">${params.category || "Not specified"}</td>
              </tr>
              <tr>
                <td style="padding:6px 0;color:#9ca0b0;font-size:13px;">Event Date</td>
                <td style="padding:6px 0;color:#e8e9ed;font-size:14px;">${formattedDate}</td>
              </tr>
            </table>
          </div>

          ${params.message ? `
          <!-- Message -->
          <div style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:18px;">
            <h3 style="color:#d946ef;font-size:12px;font-weight:700;margin:0 0 8px 0;text-transform:uppercase;letter-spacing:1px;">Message</h3>
            <p style="color:#e8e9ed;font-size:14px;line-height:1.6;margin:0;">${params.message}</p>
          </div>
          ` : ""}
        </div>

        <!-- Footer -->
        <div style="padding:16px 24px;text-align:center;border-top:1px solid rgba(255,255,255,0.06);">
          <p style="color:#5f6374;font-size:11px;margin:0;">PartyFly Contact Form · ${new Date().toLocaleString("en-IN")}</p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending contact admin notification:", error);
  }
};

export const sendChatLeadAdminNotification = async (params: {
  adminEmails?: string | string[];
  customerName: string;
  customerPhone: string;
  eventType?: string;
  theme?: string;
  eventDate?: string;
  location?: string;
  budget?: number;
  guests?: number;
  notes?: string;
  sessionId: string;
  whatsappUrl: string;
  adminUrl: string;
}): Promise<{ sent: boolean; reason?: string }> => {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, reason: "Email transporter is not configured." };
  }

  const recipients = Array.isArray(params.adminEmails)
    ? params.adminEmails.filter(Boolean).join(", ")
    : params.adminEmails ||
      process.env.ADMIN_EMAIL ||
      process.env.EMAIL_SERVER_USER;

  if (!recipients) {
    console.error("No admin recipients defined for chat lead notification email.");
    return { sent: false, reason: "No admin recipients defined." };
  }

  const details = [
    ["Name", params.customerName],
    ["Phone", formatPhoneDisplay(params.customerPhone)],
    ["Celebration", params.eventType],
    ["Theme", params.theme],
    ["Event date", params.eventDate],
    ["Location", params.location],
    [
      "Budget",
      params.budget != null ? `₹${params.budget.toLocaleString("en-IN")}` : undefined,
    ],
    ["Guests", params.guests != null ? String(params.guests) : undefined],
    ["Notes", params.notes],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: recipients,
    subject: `New chat lead: ${params.customerName} - ${params.eventType || "Celebration enquiry"}`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#111827;color:#e5e7eb;">
        <div style="background:linear-gradient(135deg,#d946ef,#ec4899);padding:24px;text-align:center;">
          <h1 style="color:#fff;font-size:20px;margin:0;">New PartyFly Chat Lead</h1>
        </div>
        <div style="padding:24px;">
          <table style="width:100%;border-collapse:collapse;">
            ${details.map(([label, value]) => `
              <tr>
                <td style="padding:8px 0;color:#9ca3af;width:120px;">${label}</td>
                <td style="padding:8px 0;color:#fff;font-weight:600;">${escapeHtml(value)}</td>
              </tr>
            `).join("")}
          </table>
          <p style="margin:20px 0 8px 0;color:#9ca3af;font-size:13px;">Chat reference: ${escapeHtml(params.sessionId)}</p>
          <p>
            <a href="${params.whatsappUrl}" style="display:inline-block;background:#22c55e;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:700;">Open WhatsApp</a>
            <a href="${params.adminUrl}" style="display:inline-block;margin-left:8px;background:#d946ef;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:700;">Open CRM lead</a>
          </p>
        </div>
      </div>
    `,
  });
  return { sent: true };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Failed to send email";
    console.error("[email] sendChatLeadAdminNotification failed:", err);
    return { sent: false, reason };
  }
};
