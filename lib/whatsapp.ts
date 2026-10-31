/**
 * Shared utility to build WhatsApp redirect URLs with pre-filled messages.
 * Used by booking API, contact API, and admin notification system.
 */

function waNumber(config: any): string {
  const wa = config?.contact?.whatsapp;
  // Handle old DB shape: contact.whatsapp = "9580305553" (plain string)
  if (typeof wa === "string" && wa) return wa.replace(/\D/g, "");
  // Handle new DB shape: contact.whatsapp = { number: "91...", ... }
  const raw =
    (typeof wa === "object" ? wa?.number : null) ||
    config?.contact?.phone ||
    process.env.ADMIN_WHATSAPP_NUMBER ||
    "";
  return raw.replace(/\D/g, "");
}

export function buildBookingWhatsAppUrl(params: {
  config: any;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress?: string;
  serviceName: string;
  serviceUrl: string;
  priceDiscounted?: number;
  priceActual?: number;
  bookingDate: string;
  bookingTime: string;
  message?: string;
  bookingId?: string;
}): string {
  const {
    customerName, customerPhone, customerEmail, customerAddress,
    serviceName, serviceUrl, priceDiscounted, priceActual,
    bookingDate, bookingTime, message, config,
  } = params;

  const formattedDate = bookingDate
    ? new Date(bookingDate).toLocaleDateString("en-IN", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    })
    : bookingDate;

  let priceText: string | null = null;
  if (priceDiscounted != null && priceDiscounted > 0) {
    if (priceActual && priceActual > priceDiscounted) {
      priceText = `₹${priceDiscounted.toLocaleString("en-IN")} (MRP: ₹${priceActual.toLocaleString("en-IN")})`;
    } else {
      priceText = `₹${priceDiscounted.toLocaleString("en-IN")}`;
    }
  }

  const lines = [
    `Hi PartyFly, I just placed a booking request and wanted to share the details here on WhatsApp.`,
    ``,
    `Here are my details:`,
    ``,
    `*Name:* ${customerName}`,
    `*Phone:* ${customerPhone}`,
    `*Email:* ${customerEmail}`,
    customerAddress ? `*Address:* ${customerAddress}` : null,
    ``,
    `*Service:* ${serviceName}`,
    priceText ? `*Price:* ${priceText}` : null,
    `*Event Date:* ${formattedDate}`,
    `*Preferred Time:* ${bookingTime}`,
    message ? `*Special Request:* ${message}` : null,
    ``,
    `*Service Page:* ${serviceUrl}`,
    ``,
    `Please let me know once my booking is confirmed. Thank you.`,
  ].filter((l) => l !== null).join("\n");

  const phone = waNumber(config);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines)}`;
}

export function buildContactWhatsAppUrl(params: {
  config: any;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress?: string;
  category?: string;
  eventDate?: string;
  message: string;
}): string {
  const {
    customerName, customerPhone, customerEmail, customerAddress,
    category, eventDate, message, config,
  } = params;

  const formattedDate = eventDate
    ? new Date(eventDate).toLocaleDateString("en-IN", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    })
    : null;

  const lines = [
    `Hi PartyFly, I would like to book a celebration with you.`,
    ``,
    `Here are my details:`,
    ``,
    `Name: ${customerName}`,
    `Phone: ${customerPhone}`,
    `Email: ${customerEmail}`,
    customerAddress ? `Address: ${customerAddress}` : null,
    category ? `Celebration type: ${category}` : null,
    formattedDate ? `Preferred event date: ${formattedDate}` : null,
    ``,
    `My requirements: ${message}`,
    ``,
    `Please share the available options, pricing, and next steps for booking.`,
    `Thank you.`,
  ].filter((l) => l !== null).join("\n");

  const phone = waNumber(config);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines)}`;
}
