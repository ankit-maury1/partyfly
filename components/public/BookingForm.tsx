"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getServiceUrlSlug } from "@/lib/format";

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

// ── Time Picker ───────────────────────────────────────────
function TimePicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (val: string) => void;
  error?: string;
}) {
  // Derive hour/minute/period from the stored "HH:MM" value (24h)
  const parseTime = (v: string): { hour: number; minute: number; period: "AM" | "PM" } => {
    if (!v) return { hour: 9, minute: 0, period: "AM" };
    const [hStr, mStr] = v.split(":");
    let h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    const period = h >= 12 ? "PM" : "AM";
    if (h > 12) h -= 12;
    if (h === 0) h = 12;
    return { hour: h, minute: m, period };
  };

  const { hour: initH, minute: initM, period: initP } = parseTime(value);
  const [hour, setHour] = useState(initH);
  const [minute, setMinute] = useState(initM);
  const [period, setPeriod] = useState<"AM" | "PM">(initP);

  // Emit 24-hour "HH:MM" string on every change
  useEffect(() => {
    let h24 = hour % 12;
    if (period === "PM") h24 += 12;
    const hStr = String(h24).padStart(2, "0");
    const mStr = String(minute).padStart(2, "0");
    onChange(`${hStr}:${mStr}`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hour, minute, period]);

  const inputClass = `w-full rounded-xl border bg-black/20 text-center text-base font-bold text-white outline-none transition-all
    focus:bg-black/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none
    ${error ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-fuchsia-500/50"}`;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold uppercase tracking-wider text-white/70">
        Preferred Time *
      </label>
      <div
        className={`flex items-center gap-1 rounded-xl border bg-black/20 px-3 py-2.5 transition-all
        ${error ? "border-red-500/50" : "border-white/10 focus-within:border-fuchsia-500/50"}`}
      >
        {/* Hour */}
        <input
          type="number"
          min={1}
          max={12}
          value={hour}
          onChange={(e) => {
            const v = Math.max(1, Math.min(12, parseInt(e.target.value) || 1));
            setHour(v);
          }}
          className="w-10 rounded-lg border-0 bg-transparent text-center text-base font-bold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          aria-label="Hour"
        />
        <span className="text-white/50 font-bold text-lg select-none">:</span>
        {/* Minute */}
        <input
          type="number"
          min={0}
          max={59}
          value={String(minute).padStart(2, "0")}
          onChange={(e) => {
            const v = Math.max(0, Math.min(59, parseInt(e.target.value) || 0));
            setMinute(v);
          }}
          className="w-10 rounded-lg border-0 bg-transparent text-center text-base font-bold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          aria-label="Minute"
        />
        {/* AM / PM toggle */}
        <div className="ml-2 flex rounded-lg overflow-hidden border border-white/10">
          {(["AM", "PM"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-2.5 py-1 text-xs font-bold transition-all duration-200 ${
                period === p
                  ? "bg-fuchsia-500 text-white"
                  : "bg-transparent text-white/50 hover:text-white/80"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        {/* Quick presets */}
        <div className="ml-auto flex gap-1">
          {[
            { label: "Morn", h: 9, m: 0, p: "AM" as const },
            { label: "Noon", h: 12, m: 0, p: "PM" as const },
            { label: "Eve", h: 6, m: 0, p: "PM" as const },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setHour(preset.h);
                setMinute(preset.m);
                setPeriod(preset.p);
              }}
              className="rounded-md px-2 py-0.5 text-[10px] font-semibold text-fuchsia-300 transition-colors hover:bg-fuchsia-500/20"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
      {error && <span className="text-xs text-red-400">{error}</span>}
      <p className="text-[11px] text-white/30">
        {value
          ? (() => {
              const [h, m] = value.split(":");
              const hNum = parseInt(h);
              const ampm = hNum >= 12 ? "PM" : "AM";
              const h12 = hNum % 12 || 12;
              return `Selected: ${h12}:${m} ${ampm}`;
            })()
          : "Select a time"}
      </p>
    </div>
  );
}

export default function BookingForm({ service, whatsappNumber }: BookingFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    customerAddress: "",
    bookingDate: "",
    bookingTime: "09:00",
    message: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  const [minDate, setMinDate] = useState("");

  useEffect(() => {
    // 2-day minimum — recalculated client-side so it's always correct
    const date = new Date();
    date.setDate(date.getDate() + 2);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    setMinDate(`${yyyy}-${mm}-${dd}`);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    setSubmitError("");
  };

  const handleTimeChange = (val: string) => {
    setFormData((prev) => ({ ...prev, bookingTime: val }));
    if (errors.bookingTime) setErrors((prev) => ({ ...prev, bookingTime: "" }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.customerName.trim()) newErrors.customerName = "Name is required";
    if (!formData.customerPhone.trim()) newErrors.customerPhone = "Phone is required";
    else if (!/^\+?[0-9\s-]{10,}$/.test(formData.customerPhone.trim())) {
      newErrors.customerPhone = "Enter a valid phone number";
    }
    if (!formData.customerEmail.trim()) newErrors.customerEmail = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customerEmail.trim())) {
      newErrors.customerEmail = "Enter a valid email address";
    }
    if (!formData.bookingDate) {
      newErrors.bookingDate = "Date is required";
    } else if (minDate && formData.bookingDate < minDate) {
      newErrors.bookingDate = "Please book at least 2 days in advance";
    }
    if (!formData.bookingTime) newErrors.bookingTime = "Time is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setSubmitError("");

    // Format time for display: convert "HH:MM" to human-readable
    const [hStr, mStr] = formData.bookingTime.split(":");
    const hNum = parseInt(hStr);
    const ampm = hNum >= 12 ? "PM" : "AM";
    const h12 = hNum % 12 || 12;
    const displayTime = `${h12}:${mStr} ${ampm}`;

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          bookingTime: displayTime,
          serviceId: service._id,
          serviceName: service.title,
          serviceUrl: `${window.location.origin}/services/${getServiceUrlSlug(service)}`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit booking. Please try again.");
      }

      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (data.whatsappUrl) {
        setWhatsappUrl(data.whatsappUrl);
        setTimeout(() => window.open(data.whatsappUrl, "_blank"), 1200);
      }
    } catch (err: any) {
      setSubmitError(err.message || "A network error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppRedirect = () => {
    const url = whatsappUrl || (() => {
      const phone = whatsappNumber?.replace(/[\s\-+]/g, "") || "918318238708";
      const serviceUrl = `${window.location.origin}/services/${getServiceUrlSlug(service)}`;
      let priceText = `₹${service.priceDiscounted.toLocaleString("en-IN")}`;
      if (service.priceActual > service.priceDiscounted) {
        priceText += ` (MRP: ₹${service.priceActual.toLocaleString("en-IN")})`;
      }
      let text = `Hi, I submitted a booking request for *${service.title}*.\n\n`;
      text += `*Price:* ${priceText}\n`;
      text += `*Name:* ${formData.customerName}\n`;
      text += `*Phone:* ${formData.customerPhone}\n`;
      text += `*Date:* ${formData.bookingDate} at ${formData.bookingTime}\n`;
      if (formData.customerAddress) text += `*Address:* ${formData.customerAddress}\n`;
      if (formData.message) text += `*Message:* ${formData.message}\n`;
      text += `\n*Service Link:* ${serviceUrl}`;
      return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    })();
    window.open(url, "_blank");
  };

  if (success) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center px-4">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10 ring-1 ring-green-500/20">
          <svg className="h-10 w-10 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="mb-2 text-2xl font-extrabold text-(--pf-text)">Booking Received! 🎉</h2>
        <p className="mx-auto mb-2 max-w-md text-sm leading-relaxed text-pf-text-secondary">
          Thank you, <strong>{formData.customerName}</strong>! We've saved your request and sent a confirmation to your email.
        </p>
        <p className="mb-6 text-xs text-green-400 font-medium animate-pulse">
          ↗ Opening WhatsApp to notify our team…
        </p>
        <div className="flex w-full max-w-xs flex-col gap-3">
          <button
            onClick={handleWhatsAppRedirect}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-[#25D366]/20 transition-all hover:brightness-110 active:scale-95"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Send Details on WhatsApp
          </button>
          <Link
            href="/services"
            className="flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-semibold text-pf-text-secondary transition-all hover:bg-white/10 active:scale-95"
          >
            Explore More Services
          </Link>
        </div>
      </div>
    );
  }

  const discountPercent = Math.round(((service.priceActual - service.priceDiscounted) / service.priceActual) * 100);

  return (
    <div className="flex flex-col gap-6">
      {/* Back Button */}
      <button
        onClick={() => router.back()}
        className="flex w-fit items-center gap-2 text-sm font-medium text-pf-text-secondary transition-colors hover:text-(--pf-text)"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to service
      </button>

      {/* Main Container */}
      <div className="grid overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-xl lg:grid-cols-[1fr_1.5fr]">
        {/* Service Summary Section */}
        <div className="flex flex-col gap-5 border-b border-white/10 bg-black/20 p-5 sm:flex-row sm:items-center sm:p-8 lg:border-b-0 lg:border-r lg:flex-col lg:items-start lg:justify-center lg:p-12">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 sm:h-28 sm:w-28 lg:h-48 lg:w-48 lg:rounded-2xl">
            <Image src={service.imageUrl} alt={service.title} fill className="object-cover" />
          </div>
          <div className="flex flex-1 flex-col justify-center">
            {service.category && (
              <span className="mb-1 w-fit rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-300">
                {service.category}
              </span>
            )}
            <h1 className="mb-2 text-lg font-bold leading-tight text-(--pf-text) sm:text-xl lg:text-3xl lg:leading-snug">
              {service.title}
            </h1>
            <div className="flex flex-wrap items-end gap-2.5 lg:mt-4">
              <span className="text-xl font-black text-fuchsia-400 sm:text-2xl">
                ₹{service.priceDiscounted.toLocaleString("en-IN")}
              </span>
              {service.priceActual > service.priceDiscounted && (
                <>
                  <span className="text-sm font-medium text-white/40 line-through mb-1">
                    ₹{service.priceActual.toLocaleString("en-IN")}
                  </span>
                  <span className="mb-1 rounded-md bg-green-500/20 px-1.5 py-0.5 text-[10px] font-bold text-green-400">
                    {discountPercent}% OFF
                  </span>
                </>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-white/50 lg:text-sm">
              {service.location && <span>📍 {service.location}</span>}
            </div>
          </div>
        </div>

        {/* Booking Form Section */}
        <div className="p-5 sm:p-8 lg:p-12">
          <div className="mb-6 lg:mb-8">
            <h2 className="text-xl font-bold text-(--pf-text) lg:text-2xl">Enter Your Details</h2>
            <p className="mt-1 text-sm text-pf-text-secondary lg:text-base">We'll get in touch shortly to confirm.</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {submitError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-400">
                {submitError}
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/70">Full Name *</label>
                <input
                  type="text"
                  name="customerName"
                  value={formData.customerName}
                  onChange={handleChange}
                  placeholder="e.g. Rahul Sharma"
                  className={`rounded-xl border bg-black/20 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-all focus:bg-black/40 ${errors.customerName ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-fuchsia-500/50"}`}
                />
                {errors.customerName && <span className="text-xs text-red-400">{errors.customerName}</span>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/70">Phone Number *</label>
                <input
                  type="tel"
                  name="customerPhone"
                  value={formData.customerPhone}
                  onChange={handleChange}
                  placeholder="e.g. 9876543210"
                  className={`rounded-xl border bg-black/20 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-all focus:bg-black/40 ${errors.customerPhone ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-fuchsia-500/50"}`}
                />
                {errors.customerPhone && <span className="text-xs text-red-400">{errors.customerPhone}</span>}
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/70">Email Address *</label>
                <input
                  type="email"
                  name="customerEmail"
                  value={formData.customerEmail}
                  onChange={handleChange}
                  placeholder="e.g. rahul@example.com"
                  className={`rounded-xl border bg-black/20 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-all focus:bg-black/40 ${errors.customerEmail ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-fuchsia-500/50"}`}
                />
                {errors.customerEmail && <span className="text-xs text-red-400">{errors.customerEmail}</span>}
              </div>

              {/* Event Date — min = today + 2 days, blocks past dates */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/70">Event Date *</label>
                <input
                  type="date"
                  name="bookingDate"
                  min={minDate}
                  value={formData.bookingDate}
                  onChange={handleChange}
                  className={`rounded-xl border bg-black/20 px-4 py-3 text-sm text-white outline-none transition-all focus:bg-black/40 ${errors.bookingDate ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-fuchsia-500/50"} [color-scheme:dark]`}
                />
                {errors.bookingDate && <span className="text-xs text-red-400">{errors.bookingDate}</span>}
                {minDate && !errors.bookingDate && (
                  <p className="text-[11px] text-white/30">Earliest available: {new Date(minDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</p>
                )}
              </div>

              {/* Upgraded Time Picker */}
              <TimePicker
                value={formData.bookingTime}
                onChange={handleTimeChange}
                error={errors.bookingTime}
              />

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/70">Event Address *</label>
                <input
                  type="text"
                  name="customerAddress"
                  value={formData.customerAddress}
                  onChange={handleChange}
                  placeholder="e.g. Flat 5B, Park Street, Kolkata — 700016"
                  autoComplete="street-address"
                  className={`rounded-xl border bg-black/20 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-all focus:bg-black/40 ${errors.customerAddress ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-fuchsia-500/50"}`}
                />
                {errors.customerAddress && <span className="text-xs text-red-400">{errors.customerAddress}</span>}
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/70">Additional Message (Optional)</label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Any specific themes, colors, or special requirements?"
                  rows={3}
                  className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-all focus:border-fuchsia-500/50 focus:bg-black/40 resize-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col items-center gap-4 border-t border-white/10 pt-6">
              <button
                type="submit"
                disabled={isSubmitting}
                className="group relative flex w-full max-w-sm items-center justify-center overflow-hidden rounded-xl bg-linear-to-r from-fuchsia-500 to-pink-600 px-6 py-4 text-sm font-bold text-white shadow-xl shadow-fuchsia-500/20 transition-all hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-70"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="h-5 w-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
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

              <div className="flex items-center gap-1.5 text-xs font-medium text-pf-text-secondary">
                <svg className="h-3.5 w-3.5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Your information is 100% secure
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
