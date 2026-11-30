/**
 * Shared utility to build WhatsApp redirect URLs with pre-filled messages.
 * Used by booking API, contact API, and admin notification system.
 */

import { formatWhatsAppNumber, formatPhoneDisplay } from "@/lib/phone";

function waNumber(config: unknown): string {
  const configRecord =
    typeof config === "object" && config !== null
      ? (config as Record<string, unknown>)
      : {};
  const contact =
    typeof configRecord.contact === "object" && configRecord.contact !== null
      ? (configRecord.contact as Record<string, unknown>)
      : {};
  const wa =
    typeof contact.whatsapp === "object" && contact.whatsapp !== null
      ? (contact.whatsapp as Record<string, unknown>)
      : contact.whatsapp;
  const waNumberValue =
    typeof wa === "object" && wa !== null
      ? (wa as Record<string, unknown>).number ||
        (wa as Record<string, unknown>).displayNumber
      : wa;
  const raw =
    (typeof waNumberValue === "string" ? waNumberValue : null) ||
    (typeof contact.phone === "string" ? contact.phone : null) ||
    "";
  return formatWhatsAppNumber(raw, "");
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
    `*Phone:* ${formatPhoneDisplay(customerPhone)}`,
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
  if (!phone) return "";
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
    `Phone: ${formatPhoneDisplay(customerPhone)}`,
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
  if (!phone) return "";
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines)}`;
}

export function buildChatLeadWhatsAppUrl(params: {
  config: unknown;
  customerName: string;
  customerPhone: string;
  eventType?: string;
  eventDate?: string;
  location?: string;
  budget?: number;
  guests?: number;
  theme?: string;
  notes?: string;
  sessionId: string;
}): string {
  const lines = [
    "Hi PartyFly, I completed a celebration planning chat.",
    "",
    `Name: ${params.customerName}`,
    `Phone: ${formatPhoneDisplay(params.customerPhone)}`,
    params.eventType ? `Celebration: ${params.eventType}` : null,
    params.theme ? `Theme: ${params.theme}` : null,
    params.eventDate ? `Event date: ${params.eventDate}` : null,
    params.location ? `Location: ${params.location}` : null,
    params.budget != null
      ? `Budget: ₹${params.budget.toLocaleString("en-IN")}`
      : null,
    params.guests != null ? `Guests: ${params.guests}` : null,
    params.notes ? `Notes: ${params.notes}` : null,
    `Chat reference: ${params.sessionId}`,
    "",
    "Please contact me to confirm availability and next steps.",
  ].filter((line): line is string => line !== null).join("\n");

  const phone = waNumber(params.config);
  if (!phone) return "";
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines)}`;
}
