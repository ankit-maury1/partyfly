"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getServiceUrlSlug } from "@/lib/format";
import { useTheme } from "@/components/ui/theme-provider";
import { formatWhatsAppNumber, formatPhoneDisplay } from "@/lib/phone";

interface ServiceData {
  _id: string;
  title: string;
  slug: string;
  shortId?: string;
  priceActual: number;
  priceDiscounted: number;
  imageUrl: string;
  duration?: string;
  location?: string;
  category?: string;
}

interface BookingFormProps {
  service: ServiceData;
  whatsappNumber?: string;
}

// ── Shared input className builder ────────────────────────────────────────────
function inputCls(error?: string) {
  return [
    "w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all",
    "bg-(--pf-surface) text-(--pf-text) placeholder:text-(--pf-text-muted)",
    "focus:bg-(--pf-surface-hover)",
    error
      ? "border-red-500/60 focus:border-red-500"
      : "border-(--pf-border) focus:border-(--pf-accent)",
  ].join(" ");
}

// ── Field Label ───────────────────────────────────────────────────────────────
function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-xs font-semibold uppercase tracking-wider text-(--pf-text-secondary)">
      {children}
    </label>
  );
}

function getMinimumBookingDate() {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// ── Time Picker ───────────────────────────────────────────────────────────────
function TimePicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (val: string) => void;
  error?: string;
}) {
  const display12 = value
    ? new Date(`1970-01-01T${value}:00`).toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      })
    : "Select a time";

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel>Preferred Time *</FieldLabel>
      <div
        className={[
          "flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 transition-all bg-(--pf-surface)",
          error ? "border-red-500/60" : "border-(--pf-border) focus-within:border-(--pf-accent)",
        ].join(" ")}
      >
        <input
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          min="00:00"
          max="23:59"
          step={60}
          aria-label="Preferred time"
          className="w-full bg-transparent text-sm font-bold text-(--pf-text) outline-none [color-scheme:light] dark:[color-scheme:dark]"
        />
      </div>
      {error && <span className="text-xs text-red-500">{error}</span>}
      <p className="text-[11px] text-(--pf-text-muted)">
        {value ? `Selected: ${display12}` : "Choose any time that works for you"}
      </p>
    </div>
  );
}

// ── Main BookingForm ──────────────────────────────────────────────────────────
export default function BookingForm({ service, whatsappNumber }: BookingFormProps) {
  const router = useRouter();
  const { theme } = useTheme();

  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    customerAddress: "",
    bookingDate: "",
    bookingTime: "",
    eventType: "",
    guestCount: "",
    venueType: "",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [minDate] = useState(getMinimumBookingDate);
  const [showWhatsAppAlert, setShowWhatsAppAlert] = useState(false);
  const [bookingReference, setBookingReference] = useState("");
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setSubmitError("");
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!formData.customerName.trim()) e.customerName = "Name is required";
    if (!formData.customerPhone.trim()) e.customerPhone = "Phone is required";
    else if (!/^\+?[0-9\s-]{10,}$/.test(formData.customerPhone.trim())) e.customerPhone = "Enter a valid phone number";
    if (!formData.customerEmail.trim()) e.customerEmail = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customerEmail.trim())) e.customerEmail = "Enter a valid email address";
    if (!formData.bookingDate) e.bookingDate = "Date is required";
    else if (minDate && formData.bookingDate < minDate) e.bookingDate = "Please book at least 2 days in advance";
    if (!formData.bookingTime) e.bookingTime = "Time is required";
    else if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(formData.bookingTime)) e.bookingTime = "Choose a valid time";
    if (!formData.customerAddress.trim()) e.customerAddress = "Event address is required";
    if (formData.guestCount) {
      const guestCount = Number(formData.guestCount);
      if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 10000) {
        e.guestCount = "Enter a guest count between 1 and 10,000";
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    if (!navigator.onLine) {
      setSubmitError("You appear to be offline. Reconnect to the internet and try again.");
      return;
    }
    setIsSubmitting(true);
    setSubmitError("");
    const [hStr, mStr] = formData.bookingTime.split(":");
    const hNum = parseInt(hStr);
    const displayTime = `${hNum % 12 || 12}:${mStr} ${hNum >= 12 ? "PM" : "AM"}`;
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 20000);
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          ...formData, bookingTime: displayTime,
          serviceId: service._id, serviceName: service.title,
          serviceUrl: `${window.location.origin}/services/${getServiceUrlSlug(service)}`,
        }),
      });
      window.clearTimeout(timeout);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to submit booking.");
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (data.whatsappUrl) {
        setWhatsappUrl(data.whatsappUrl);
      }
      if (data.bookingReference) {
        setBookingReference(data.bookingReference);
      }
      // Show the WhatsApp alert instead of auto-redirecting
      setShowWhatsAppAlert(true);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setSubmitError("The request took too long. Check your connection and try again.");
      } else if (!navigator.onLine || (err instanceof TypeError && err.message.includes("fetch"))) {
        setSubmitError("Unable to reach the server. Check your internet connection and try again.");
      } else if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError("We could not submit your booking. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppRedirect = () => {
    setShowWhatsAppAlert(false);
    const url = whatsappUrl || (() => {
      const phone = formatWhatsAppNumber(whatsappNumber);
      const serviceUrl = `${window.location.origin}/services/${getServiceUrlSlug(service)}`;
      let priceText = `₹${service.priceDiscounted.toLocaleString("en-IN")}`;
      if (service.priceActual > service.priceDiscounted)
        priceText += ` (MRP: ₹${service.priceActual.toLocaleString("en-IN")})`;
      // Customer-voice fallback message (mirrors whatsapp.ts)
      const lines = [
        `Hi! I just placed a booking request on *PartyFly* and wanted to confirm it here on WhatsApp.`,
        ``,
        `Here are my details:`,
        ``,
        `*Name:* ${formData.customerName}`,
        `*Phone:* ${formatPhoneDisplay(formData.customerPhone)}`,
        `*Email:* ${formData.customerEmail}`,
        formData.customerAddress ? `*Address:* ${formData.customerAddress}` : null,
        ``,
        `*Service:* ${service.title}`,
        `*Price:* ${priceText}`,
        `*Event Date:* ${formData.bookingDate}`,
        `*Preferred Time:* ${formData.bookingTime}`,
        formData.message ? `*Special Request:* ${formData.message}` : null,
        ``,
        `*Service Page:* ${serviceUrl}`,
        ``,
        `Please let me know once my booking is confirmed. Thank you!`,
      ].filter(Boolean).join("\n");
      return `https://wa.me/${phone}?text=${encodeURIComponent(lines)}`;
    })();
    window.open(url, "_blank");
  };

  const discountPercent = Math.round(
    ((service.priceActual - service.priceDiscounted) / service.priceActual) * 100
  );
  const dateColorScheme = theme === "dark" ? "[color-scheme:dark]" : "[color-scheme:light]";

  // ── Success State ────────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center text-center px-6 animate-fade-in-up pb-24">

        {/* ── WhatsApp Warning Modal ────────────────────────────────────── */}
        {showWhatsAppAlert && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowWhatsAppAlert(false)}
            />
            {/* Modal card */}
            <div className="relative z-10 w-full max-w-sm rounded-2xl border border-(--pf-border) bg-(--pf-bg) p-6 shadow-2xl animate-fade-in-up">
              {/* WhatsApp icon */}
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366]/15">
                <svg className="h-8 w-8 text-[#25D366]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </div>

              <h3 className="mb-2 text-lg font-extrabold text-(--pf-text)">
                Booking request received
              </h3>
              <p className="mb-1 text-sm leading-relaxed text-(--pf-text-secondary)">
                Your request is saved and our team has been notified by email. You can optionally continue on WhatsApp for a faster conversation.
              </p>

              {/* Warning banner */}
              <div className="my-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3">
                <svg className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-400">
                  WhatsApp is optional. Your booking is already submitted and will be reviewed by our team.
                </p>
              </div>

              {/* CTAs */}
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={handleWhatsAppRedirect}
                  id="whatsapp-confirm-btn"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#25D366]/20 transition-all hover:brightness-110 active:scale-95"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  Continue on WhatsApp
                </button>
                <button
                  onClick={() => setShowWhatsAppAlert(false)}
                  className="w-full rounded-xl border border-(--pf-border) px-4 py-3 text-xs font-medium text-(--pf-text-muted) transition-all hover:bg-(--pf-surface) hover:text-(--pf-text-secondary) active:scale-95"
                >
                  Not now
                </button>
                <button
                  type="button"
                  onClick={() => setShowWhatsAppAlert(false)}
                  className="w-full rounded-xl border border-(--pf-border) px-4 py-3 text-sm font-semibold text-(--pf-text-secondary) transition-colors hover:bg-(--pf-surface-hover) hover:text-(--pf-text)"
                >
                  Continue without WhatsApp
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Booking confirmed card ────────────────────────────────────── */}
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10 ring-2 ring-green-500/20">
          <svg className="h-10 w-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="mb-2 text-2xl font-extrabold text-(--pf-text)">Booking Received!</h2>
        <p className="mx-auto mb-4 max-w-md text-sm leading-relaxed text-(--pf-text-secondary)">
          Thank you, <strong className="text-(--pf-text)">{formData.customerName}</strong>! We've saved your request and sent a confirmation to your email.
        </p>
        {bookingReference && (
          <div className="mb-6 rounded-xl border border-(--pf-border) bg-(--pf-surface) px-4 py-3 text-sm">
            <p className="text-xs text-(--pf-text-muted)">Your booking reference</p>
            <p className="mt-1 font-mono font-bold tracking-wider text-(--pf-accent)">{bookingReference}</p>
            <Link
              href={`/booking-status?reference=${encodeURIComponent(bookingReference)}`}
              className="mt-2 inline-block text-xs font-semibold text-(--pf-accent) underline"
            >
              Track booking status
            </Link>
          </div>
        )}

        {/* Optional WhatsApp follow-up */}
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-(--pf-border) bg-(--pf-surface) px-4 py-3 max-w-xs text-left">
          <svg className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <p className="text-xs leading-relaxed text-(--pf-text-secondary)">
            WhatsApp is optional if you would like to share details directly with our team.
          </p>
        </div>

        <div className="flex w-full max-w-xs flex-col gap-3">
          <button onClick={handleWhatsAppRedirect}
            id="whatsapp-send-btn"
            className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-[#25D366]/25 transition-all hover:brightness-110 active:scale-95">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Continue on WhatsApp (Optional)
          </button>
          <Link href="/services"
            className="flex items-center justify-center rounded-xl border border-(--pf-border) bg-(--pf-surface) px-6 py-3.5 text-sm font-semibold text-(--pf-text-secondary) transition-all hover:bg-(--pf-surface-hover) hover:text-(--pf-text) active:scale-95">
            Explore More Services
          </Link>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // LAYOUT:
  //  • Mobile/Tablet  → sticky hero image → form card slides up on scroll
  //  • Desktop (lg+)  → sticky left panel (image + info) + scrollable right form
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ════════════════════════════════════════════════════════════════
          MOBILE / TABLET  (hidden on lg+)
          Sticky hero image → card slides over it on scroll
      ════════════════════════════════════════════════════════════════ */}
      <div className="relative lg:hidden">

        {/* ── Sticky hero image ─────────────────────────────────────── */}
        <div className="sticky top-0 z-0 h-[52vw] min-h-[220px] max-h-[380px] w-full overflow-hidden">
          <Image
            src={service.imageUrl}
            alt={service.title}
            fill
            className="object-cover"
            priority
            sizes="100vw"
          />
          {/* Dark-to-transparent gradient so the card edge blends in */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--pf-bg)] via-[var(--pf-bg)]/60 to-transparent" />
          {/* Back button overlaid on image */}
          <button
            onClick={() => router.back()}
            className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-all hover:bg-black/60 active:scale-95"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>
        </div>

        {/* ── Sliding form card (negative margin → overlaps image) ───── */}
        <div className="relative z-10 -mt-10 rounded-t-[2rem] bg-(--pf-bg) pb-28 shadow-[0_-8px_40px_rgba(0,0,0,0.18)]">

          {/* ── Service info (inside card, at top) ─────────────────── */}
          <div className="px-5 pt-6 pb-4 sm:px-8">
            {service.category && (
              <span className="mb-2 inline-block rounded-full bg-(--pf-accent-soft) px-3 py-0.5 text-xs font-semibold text-(--pf-accent)">
                {service.category}
              </span>
            )}
            <h1 className="text-xl font-extrabold leading-tight text-(--pf-text) sm:text-2xl">
              {service.title}
            </h1>

            {/* Price row */}
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <span className="text-2xl font-black text-(--pf-accent)">
                ₹{service.priceDiscounted.toLocaleString("en-IN")}
              </span>
              {service.priceActual > service.priceDiscounted && (
                <>
                  <span className="mb-0.5 text-sm font-medium text-(--pf-text-muted) line-through">
                    ₹{service.priceActual.toLocaleString("en-IN")}
                  </span>
                  <span className="mb-0.5 rounded-md bg-green-500/15 px-1.5 py-0.5 text-[10px] font-bold text-green-600 dark:text-green-400">
                    {discountPercent}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Meta row */}
            <div className="mt-2 flex flex-wrap gap-4 text-xs font-medium text-(--pf-text-secondary)">
              {service.location && <span>{service.location}</span>}
              {service.duration && (
                <span className="flex items-center gap-1">
                  <svg className="h-3.5 w-3.5 text-(--pf-accent)" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {service.duration}
                </span>
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="mx-5 border-t border-(--pf-border) sm:mx-8" />

          {/* ── Form ──────────────────────────────────────────────────── */}
          <div className="px-5 pt-6 sm:px-8">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-(--pf-text)">Enter Your Details</h2>
              <p className="mt-0.5 text-sm text-(--pf-text-secondary)">We'll get in touch shortly to confirm.</p>
            </div>
            <MobileForm
              formData={formData} errors={errors} submitError={submitError}
              isSubmitting={isSubmitting} isOnline={isOnline} minDate={minDate} dateColorScheme={dateColorScheme}
              handleChange={handleChange}
              handleTimeChange={(val) => {
                setFormData((prev) => ({ ...prev, bookingTime: val }));
                if (errors.bookingTime) setErrors((prev) => ({ ...prev, bookingTime: "" }));
              }}
              handleSubmit={handleSubmit}
            />
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          DESKTOP  (hidden below lg)
          Sticky left panel (image + service info) + scrollable right form
      ════════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex lg:min-h-screen">

        {/* ── LEFT: sticky image + info panel ──────────────────────── */}
        <div className="sticky top-0 h-screen w-[42%] shrink-0 overflow-hidden">
          {/* Full-height image */}
          <Image
            src={service.imageUrl}
            alt={service.title}
            fill
            className="object-cover"
            priority
            sizes="42vw"
          />
          {/* Gradient overlay — bottom half */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

          {/* Back button */}
          <button
            onClick={() => router.back()}
            className="absolute left-6 top-6 flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-all hover:bg-black/60 active:scale-95"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>

          {/* Service info overlaid at bottom of image */}
          <div className="absolute inset-x-0 bottom-0 p-8 pb-10">
            {service.category && (
              <span className="mb-3 inline-block rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
                {service.category}
              </span>
            )}
            <h1 className="text-2xl font-extrabold leading-snug text-white xl:text-3xl">
              {service.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-end gap-2.5">
              <span className="text-2xl font-black text-fuchsia-300">
                ₹{service.priceDiscounted.toLocaleString("en-IN")}
              </span>
              {service.priceActual > service.priceDiscounted && (
                <>
                  <span className="mb-0.5 text-sm font-medium text-white/60 line-through">
                    ₹{service.priceActual.toLocaleString("en-IN")}
                  </span>
                  <span className="mb-0.5 rounded-md bg-green-500/25 px-1.5 py-0.5 text-[10px] font-bold text-green-300">
                    {discountPercent}% OFF
                  </span>
                </>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-4 text-xs font-medium text-white/70">
              {service.location && <span>{service.location}</span>}
              {service.duration && (
                <span className="flex items-center gap-1">
                  <svg className="h-3.5 w-3.5 text-fuchsia-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {service.duration}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT: scrollable form ────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto bg-(--pf-bg) px-10 py-12 xl:px-16">
          {/* Section header */}
          <div className="mb-8 max-w-lg">
            <h2 className="text-2xl font-bold text-(--pf-text) xl:text-3xl">Enter Your Details</h2>
            <p className="mt-1.5 text-sm text-(--pf-text-secondary) xl:text-base">
              We'll get in touch shortly to confirm.
            </p>
          </div>

          <MobileForm
            formData={formData} errors={errors} submitError={submitError}
            isSubmitting={isSubmitting} isOnline={isOnline} minDate={minDate} dateColorScheme={dateColorScheme}
            handleChange={handleChange}
            handleTimeChange={(val) => {
              setFormData((prev) => ({ ...prev, bookingTime: val }));
              if (errors.bookingTime) setErrors((prev) => ({ ...prev, bookingTime: "" }));
            }}
            handleSubmit={handleSubmit}
          />
          {/* Bottom padding for desktop (no bottom nav) */}
          <div className="h-12" />
        </div>
      </div>
    </>
  );
}

// ── Shared form fields (used in both mobile + desktop panels) ─────────────────
function MobileForm({
  formData, errors, submitError, isSubmitting, isOnline, minDate, dateColorScheme,
  handleChange, handleTimeChange, handleSubmit,
}: {
  formData: Record<string, string>;
  errors: Record<string, string>;
  submitError: string;
  isSubmitting: boolean;
  isOnline: boolean;
  minDate: string;
  dateColorScheme: string;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  handleTimeChange: (val: string) => void;
  handleSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 max-w-lg" noValidate>
      {!isOnline && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm font-medium text-amber-700 dark:text-amber-400" role="status">
          You are offline. Your booking will be available to submit when the connection returns.
        </div>
      )}

      {submitError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500">
          {submitError}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Full Name */}
        <div className="flex flex-col gap-1.5">
          <FieldLabel>Full Name *</FieldLabel>
          <input type="text" name="customerName" value={formData.customerName} onChange={handleChange}
            placeholder="e.g. Rahul Sharma" autoComplete="name" className={inputCls(errors.customerName)} />
          {errors.customerName && <span className="text-xs text-red-500">{errors.customerName}</span>}
        </div>

        {/* Phone */}
        <div className="flex flex-col gap-1.5">
          <FieldLabel>Phone Number *</FieldLabel>
          <input type="tel" name="customerPhone" value={formData.customerPhone} onChange={handleChange}
            placeholder="e.g. 98765 43210 or +91 98765 43210" autoComplete="tel" className={inputCls(errors.customerPhone)} />
          {errors.customerPhone && <span className="text-xs text-red-500">{errors.customerPhone}</span>}
        </div>

        {/* Email */}
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <FieldLabel>Email Address *</FieldLabel>
          <input type="email" name="customerEmail" value={formData.customerEmail} onChange={handleChange}
            placeholder="e.g. rahul@example.com" autoComplete="email" className={inputCls(errors.customerEmail)} />
          {errors.customerEmail && <span className="text-xs text-red-500">{errors.customerEmail}</span>}
        </div>

        {/* Event Date */}
        <div className="flex flex-col gap-1.5">
          <FieldLabel>Event Date *</FieldLabel>
          <input type="date" name="bookingDate" min={minDate} value={formData.bookingDate}
            onChange={handleChange} className={`${inputCls(errors.bookingDate)} ${dateColorScheme}`} />
          {errors.bookingDate
            ? <span className="text-xs text-red-500">{errors.bookingDate}</span>
            : minDate && (
              <p className="text-[11px] text-(--pf-text-muted)">
                Earliest: {new Date(minDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
              </p>
            )
          }
        </div>

        {/* Time */}
        <TimePicker value={formData.bookingTime} onChange={handleTimeChange} error={errors.bookingTime} />

        {/* Address */}
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <FieldLabel>Event Address *</FieldLabel>
          <input type="text" name="customerAddress" value={formData.customerAddress} onChange={handleChange}
            placeholder="e.g. Flat 5B, Park Street, Kolkata — 700016" autoComplete="street-address"
            className={inputCls(errors.customerAddress)} />
          {errors.customerAddress && <span className="text-xs text-red-500">{errors.customerAddress}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <FieldLabel>Event Type</FieldLabel>
          <select name="eventType" value={formData.eventType} onChange={handleChange} className={inputCls()}>
            <option value="">Select event type</option>
            <option value="Birthday">Birthday</option>
            <option value="Anniversary">Anniversary</option>
            <option value="Wedding">Wedding</option>
            <option value="Baby Shower">Baby Shower</option>
            <option value="Corporate Event">Corporate Event</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <FieldLabel>Approx. Guests</FieldLabel>
          <input type="number" name="guestCount" min={1} max={10000} value={formData.guestCount}
            onChange={handleChange} placeholder="e.g. 25" className={inputCls(errors.guestCount)} />
          {errors.guestCount && <span className="text-xs text-red-500">{errors.guestCount}</span>}
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <FieldLabel>Venue Type</FieldLabel>
          <select name="venueType" value={formData.venueType} onChange={handleChange} className={inputCls()}>
            <option value="">Select venue type</option>
            <option value="Home">Home</option>
            <option value="Banquet Hall">Banquet Hall</option>
            <option value="Hotel">Hotel</option>
            <option value="Restaurant">Restaurant</option>
            <option value="Outdoor Venue">Outdoor Venue</option>
            <option value="Office">Office</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Message */}
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <FieldLabel>Additional Message (Optional)</FieldLabel>
          <textarea name="message" value={formData.message} onChange={handleChange}
            placeholder="Any specific themes, colors, or special requirements?" rows={3}
            className="w-full resize-none rounded-xl border border-(--pf-border) bg-(--pf-surface) px-4 py-3 text-sm text-(--pf-text) placeholder:text-(--pf-text-muted) outline-none transition-all focus:border-(--pf-accent) focus:bg-(--pf-surface-hover)" />
        </div>
      </div>

      {/* Submit */}
      <div className="flex flex-col items-center gap-4 border-t border-(--pf-border) pt-5 mt-1">
        <button type="submit" disabled={isSubmitting} id="booking-submit-btn"
          className="pf-btn pf-btn-primary group relative w-full overflow-hidden rounded-xl px-6 py-4 text-sm disabled:pointer-events-none disabled:opacity-70 sm:max-w-sm">
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Processing…
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Confirm Booking Request
              <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </span>
          )}
        </button>

        <div className="flex items-center gap-1.5 text-xs font-medium text-(--pf-text-secondary)">
          <svg className="h-3.5 w-3.5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          Your information is 100% secure
        </div>
      </div>
    </form>
  );
}
