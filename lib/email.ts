import nodemailer from "nodemailer";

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
      auth: { user, pass },
    });
  }
  return _transporter;
}

// ── Customer Confirmation Email ──────────────────────────
export const sendCustomerConfirmationEmail = async (
  email: string,
  customerName: string,
  serviceName: string,
  serviceUrl: string,
  date: string,
  time: string
) => {
  const transporter = getTransporter();
  if (!transporter) return;

  const formattedDate = new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: email,
    subject: `Booking Confirmed ✨ – ${serviceName} | PartyFly`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #fafafa;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #d946ef, #ec4899, #f97316); padding: 32px 24px; text-align: center; border-radius: 0 0 24px 24px;">
          <h1 style="color: #fff; font-size: 24px; margin: 0 0 4px 0; font-weight: 800;">PartyFly 🎉</h1>
          <p style="color: rgba(255,255,255,0.85); font-size: 13px; margin: 0;">Making Every Celebration Magical</p>
        </div>

        <!-- Body -->
        <div style="padding: 32px 24px;">
          <h2 style="color: #1a1a2e; font-size: 20px; margin: 0 0 16px 0;">Hi ${customerName}! 👋</h2>
          <p style="color: #444; font-size: 15px; line-height: 1.7; margin: 0 0 20px 0;">
            Thank you for showing interest in 
            <a href="${serviceUrl}" target="_blank" style="color: #d946ef; text-decoration: none; font-weight: 700;">${serviceName}</a>.
            We've received your booking request and our team is already on it!
          </p>

          <!-- Booking Details Card -->
          <div style="background: #fff; border: 1px solid #f0e0f0; border-radius: 16px; padding: 20px; margin: 0 0 24px 0;">
            <h3 style="color: #1a1a2e; font-size: 14px; font-weight: 700; margin: 0 0 14px 0; text-transform: uppercase; letter-spacing: 0.5px;">
              📋 Booking Summary
            </h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #888; font-size: 13px; width: 100px;">Service</td>
                <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600;">${serviceName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #888; font-size: 13px; border-top: 1px solid #f5f5f5;">Date</td>
                <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600; border-top: 1px solid #f5f5f5;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #888; font-size: 13px; border-top: 1px solid #f5f5f5;">Time</td>
                <td style="padding: 8px 0; color: #1a1a2e; font-size: 14px; font-weight: 600; border-top: 1px solid #f5f5f5;">${time}</td>
              </tr>
            </table>
          </div>

          <p style="color: #666; font-size: 14px; line-height: 1.6; margin: 0 0 24px 0;">
            Our team will reach out to you shortly to confirm the details and discuss any customizations. 
            Feel free to reply to this email if you have any questions!
          </p>

          <!-- CTA -->
          <div style="text-align: center;">
            <a href="${serviceUrl}" target="_blank" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #d946ef, #ec4899); color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 14px;">
              View Service Details →
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="padding: 20px 24px; text-align: center; border-top: 1px solid #f0f0f0;">
          <p style="color: #aaa; font-size: 12px; margin: 0;">
            © ${new Date().getFullYear()} PartyFly · Making Every Celebration Magical
          </p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending customer email:", error);
  }
};

// ── Admin Notification Email ─────────────────────────────
export const sendAdminNotificationEmail = async (
  customerName: string,
  customerPhone: string,
  customerEmail: string,
  serviceName: string,
  date: string,
  time: string,
  message: string,
  bookingId: string,
  adminUrl: string
) => {
  const transporter = getTransporter();
  if (!transporter) return;

  const adminEmails = process.env.EMAIL_SERVER_USER;

  const formattedDate = new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
    to: adminEmails,
    subject: `🔔 New Booking: ${serviceName} — ${customerName}`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0c0d12; color: #e8e9ed;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #d946ef, #ec4899); padding: 24px; text-align: center;">
          <h1 style="color: #fff; font-size: 18px; margin: 0; font-weight: 800;">🔔 New Booking Request</h1>
        </div>

        <!-- Body -->
        <div style="padding: 28px 24px;">
          <!-- Customer Card -->
          <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 18px; margin: 0 0 18px 0;">
            <h3 style="color: #d946ef; font-size: 12px; font-weight: 700; margin: 0 0 12px 0; text-transform: uppercase; letter-spacing: 1px;">
              Customer Details
            </h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px; width: 80px;">Name</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px; font-weight: 600;">${customerName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Phone</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px;">
                  <a href="tel:${customerPhone}" style="color: #d946ef; text-decoration: none;">${customerPhone}</a>
                </td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Email</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px;">
                  <a href="mailto:${customerEmail}" style="color: #d946ef; text-decoration: none;">${customerEmail}</a>
                </td>
              </tr>
            </table>
          </div>

          <!-- Booking Card -->
          <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 18px; margin: 0 0 18px 0;">
            <h3 style="color: #d946ef; font-size: 12px; font-weight: 700; margin: 0 0 12px 0; text-transform: uppercase; letter-spacing: 1px;">
              Booking Details
            </h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px; width: 80px;">Service</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px; font-weight: 600;">${serviceName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Date</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #9ca0b0; font-size: 13px;">Time</td>
                <td style="padding: 6px 0; color: #e8e9ed; font-size: 14px;">${time}</td>
              </tr>
            </table>
          </div>

          ${message ? `
          <!-- Message Card -->
          <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 18px; margin: 0 0 18px 0;">
            <h3 style="color: #d946ef; font-size: 12px; font-weight: 700; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">
              Customer Message
            </h3>
            <p style="color: #e8e9ed; font-size: 14px; line-height: 1.6; margin: 0;">${message}</p>
          </div>
          ` : ""}

          <!-- CTA -->
          <div style="text-align: center; margin-top: 24px;">
            <a href="${adminUrl}/admin/bookings/${bookingId}" target="_blank" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #d946ef, #ec4899); color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 14px;">
              View in Admin Panel →
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="padding: 16px 24px; text-align: center; border-top: 1px solid rgba(255,255,255,0.06);">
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
    console.error("Error sending admin email:", error);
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

  const adminEmail = process.env.EMAIL_SERVER_USER;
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
    to: adminEmail,
    subject: `📬 New Contact: ${params.customerName} — ${params.category || "General Enquiry"}`,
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
                  <a href="tel:${params.customerPhone}" style="color:#d946ef;text-decoration:none;">${params.customerPhone}</a>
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

