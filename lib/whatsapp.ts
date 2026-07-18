/**
 * Shared utility to build WhatsApp redirect URLs with pre-filled messages.
 * Used by booking API, contact API, and admin notification system.
 */

function waNumber(config: any): string {
  const raw =
    config?.contact?.whatsapp?.number ||
    config?.contact?.phone ||
    process.env.ADMIN_WHATSAPP_NUMBER ||
    "";
  // Strip all non-digits
  return raw.replace(/\D/g, "");
}

export function buildBookingWhatsAppUrl(params: {
  config: any;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress?: string;
  serviceName: string;
  bookingDate: string;
  bookingTime: string;
  message?: string;
  bookingId: string;
  adminUrl: string;
}): string {
  const {
    customerName, customerPhone, customerEmail, customerAddress,
    serviceName, bookingDate, bookingTime, message, bookingId, adminUrl, config,
  } = params;

  const formattedDate = bookingDate
    ? new Date(bookingDate).toLocaleDateString("en-IN", {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
      })
    : bookingDate;

  const lines = [
    `🎉 *New Booking Request — PartyFly*`,
    ``,
    `👤 *Name:* ${customerName}`,
    `📞 *Phone:* ${customerPhone}`,
    `📧 *Email:* ${customerEmail}`,
    customerAddress ? `📍 *Address:* ${customerAddress}` : null,
    ``,
    `🎂 *Service:* ${serviceName}`,
    `📅 *Date:* ${formattedDate}`,
    `⏰ *Time:* ${bookingTime}`,
    message ? `💬 *Message:* ${message}` : null,
    ``,
    `🔗 *View in Admin:* ${adminUrl}/admin/bookings/${bookingId}`,
    ``,
    `_Sent via PartyFly Booking System_`,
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
    `📬 *New Contact — PartyFly*`,
    ``,
    `👤 *Name:* ${customerName}`,
    `📞 *Phone:* ${customerPhone}`,
    `📧 *Email:* ${customerEmail}`,
    customerAddress ? `📍 *Address:* ${customerAddress}` : null,
    ``,
    category ? `🎊 *Occasion:* ${category}` : null,
    formattedDate ? `📅 *Event Date:* ${formattedDate}` : null,
    ``,
    `💬 *Message:* ${message}`,
    ``,
    `_Sent via PartyFly Contact Form_`,
  ].filter((l) => l !== null).join("\n");

  const phone = waNumber(config);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines)}`;
}
