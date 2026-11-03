"use client";

import { useState, useEffect, useRef } from "react";

interface CategoryData {
  _id: string;
  name: string;
  slug: string;
  shortId?: string;
  imageUrl?: string;
  icon?: string;
}

interface ContactFormProps {
  categories: CategoryData[];
  whatsappNumber?: string;
}

function CelebrationSelector({
  categories,
  value,
  customValue,
  onSelect,
  onCustomChange,
}: {
  categories: CategoryData[];
  value: string;
  customValue: string;
  onSelect: (name: string) => void;
  onCustomChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectorRef = useRef<HTMLDivElement>(null);
  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(query.trim().toLowerCase())
  );
  const selectedLabel = value || customValue;

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!selectorRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  return (
    <div ref={selectorRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex min-h-14 w-full items-center justify-between rounded-2xl border px-4 text-left text-sm transition-all"
        style={{
          background: "var(--pf-bg)",
          color: selectedLabel ? "var(--pf-text)" : "var(--pf-text-muted)",
          borderColor: open ? "var(--pf-accent)" : "var(--pf-border)",
        }}
      >
        <span className="truncate">{selectedLabel || "Select a celebration type"}</span>
        <svg className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-2xl border p-2 shadow-2xl backdrop-blur-xl" style={{ background: "var(--pf-surface)", borderColor: "var(--pf-border)" }}>
          <div className="flex items-center gap-2 rounded-xl border px-3" style={{ background: "var(--pf-bg)", borderColor: "var(--pf-border)" }}>
            <svg className="h-4 w-4 shrink-0 text-pf-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search celebrations"
              className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
              style={{ color: "var(--pf-text)" }}
            />
          </div>
          <div role="listbox" className="mt-2 max-h-56 overflow-y-auto">
            {filteredCategories.map((category) => (
              <button
                key={category._id}
                type="button"
                role="option"
                aria-selected={value === category.name}
                onClick={() => { onSelect(category.name); setQuery(""); setOpen(false); }}
                className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-left text-sm transition-colors hover:bg-pf-surface-hover"
                style={{ color: "var(--pf-text)" }}
              >
                {category.name}
                {value === category.name && <span className="text-pf-accent">Selected</span>}
              </button>
            ))}
            {filteredCategories.length === 0 && (
              <p className="px-3 py-4 text-sm text-pf-text-secondary">No matching celebration types.</p>
            )}
            <div className="my-1 border-t" style={{ borderColor: "var(--pf-border)" }} />
            <button
              type="button"
              onClick={() => { onSelect(""); setOpen(false); }}
              className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-semibold text-pf-accent hover:bg-pf-surface-hover"
            >
              Enter a custom celebration
            </button>
          </div>
        </div>
      )}
      {!value && (
        <input
          type="text"
          value={customValue}
          onChange={(event) => onCustomChange(event.target.value)}
          placeholder="Custom celebration (optional)"
          className="mt-2 min-h-12 w-full rounded-2xl border px-4 text-sm outline-none transition-all"
          style={{ background: "var(--pf-bg)", color: "var(--pf-text)", borderColor: "var(--pf-border)" }}
        />
      )}
    </div>
  );
}

// ── Time Picker (same as BookingForm) ────────────────────
function TimePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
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

  useEffect(() => {
    let h24 = hour % 12;
    if (period === "PM") h24 += 12;
    const hStr = String(h24).padStart(2, "0");
    const mStr = String(minute).padStart(2, "0");
    onChange(`${hStr}:${mStr}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hour, minute, period]);

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
        Preferred Time (Optional)
      </label>
      <div
        className="flex items-center gap-1 rounded-xl border px-3 py-2.5 transition-all"
        style={{ border: "1px solid var(--pf-border)", background: "var(--pf-surface)" }}
      >
        <input
          type="number"
          min={1}
          max={12}
          value={hour}
          onChange={(e) => setHour(Math.max(1, Math.min(12, parseInt(e.target.value) || 1)))}
          className="w-10 rounded-lg border-0 bg-transparent text-center text-base font-bold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          style={{ color: "var(--pf-text)" }}
          aria-label="Hour"
        />
        <span className="font-bold text-lg select-none" style={{ color: "var(--pf-text-muted)" }}>:</span>
        <input
          type="number"
          min={0}
          max={59}
          value={String(minute).padStart(2, "0")}
          onChange={(e) => setMinute(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
          className="w-10 rounded-lg border-0 bg-transparent text-center text-base font-bold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          style={{ color: "var(--pf-text)" }}
          aria-label="Minute"
        />
        <div
          className="ml-2 flex rounded-lg overflow-hidden"
          style={{ border: "1px solid var(--pf-border)" }}
        >
          {(["AM", "PM"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className="px-2.5 py-1 text-xs font-bold transition-all duration-200"
              style={{
                background: period === p ? "var(--pf-accent)" : "transparent",
                color: period === p ? "#fff" : "var(--pf-text-muted)",
              }}
            >
              {p}
            </button>
          ))}
        </div>
        {/* <div className="ml-auto flex gap-1">
          {[
            { label: "Morn", h: 9, m: 0, p: "AM" as const },
            { label: "Noon", h: 12, m: 0, p: "PM" as const },
            { label: "Eve", h: 6, m: 0, p: "PM" as const },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => { setHour(preset.h); setMinute(preset.m); setPeriod(preset.p); }}
              className="rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors hover:opacity-80"
              style={{ color: "var(--pf-accent)", background: "var(--pf-accent-soft)" }}
            >
              {preset.label}
            </button>
          ))}
        </div> */}
      </div>
    </div>
  );
}

// ── Main Contact Form ─────────────────────────────────────
export default function ContactForm({ categories, whatsappNumber }: ContactFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    category: "",
    eventDate: "",
    eventTime: "09:00",
    address: "",
    message: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  // Custom celebration free-text (when not in list)
  const [customCelebration, setCustomCelebration] = useState("");
  const [minDate, setMinDate] = useState("");

  useEffect(() => {
    // 2-day minimum date — blocks past dates and within 2 days from today
    const date = new Date();
    date.setDate(date.getDate() + 2);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    setMinDate(`${yyyy}-${mm}-${dd}`);
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setSubmitError("");
  };

  const handleTimeChange = (val: string) => {
    setFormData((prev) => ({ ...prev, eventTime: val }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.phone.trim()) newErrors.phone = "Phone is required";
    else if (!/^\+?[0-9\s-]{10,}$/.test(formData.phone.trim())) {
      newErrors.phone = "Enter a valid phone number";
    }
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "Enter a valid email address";
    }
    if (formData.eventDate && minDate && formData.eventDate < minDate) {
      newErrors.eventDate = "Please book at least 2 days in advance";
    }
    if (!formData.message.trim()) newErrors.message = "Message is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setSubmitError("");

    // Resolve category from pill or custom input
    const resolvedCategory = formData.category || customCelebration;

    // Format time
    let displayTime = "";
    if (formData.eventDate && formData.eventTime) {
      const [hStr, mStr] = formData.eventTime.split(":");
      const hNum = parseInt(hStr);
      const ampm = hNum >= 12 ? "PM" : "AM";
      const h12 = hNum % 12 || 12;
      displayTime = `${h12}:${mStr} ${ampm}`;
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          category: resolvedCategory,
          eventTime: displayTime || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit. Please try again.");
      }

      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (data.whatsappUrl) {
        setWhatsappUrl(data.whatsappUrl);
        setTimeout(() => window.open(data.whatsappUrl, "_blank"), 1500);
      }
    } catch (err: any) {
      setSubmitError(err.message || "A network error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center px-4">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10 ring-1 ring-green-500/20">
          <svg className="h-10 w-10 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="mb-3 text-3xl font-extrabold" style={{ color: "var(--pf-text)" }}>
          Message Sent Successfully!
        </h2>
        <p className="mx-auto mb-2 max-w-md text-base leading-relaxed" style={{ color: "var(--pf-text-secondary)" }}>
          Thank you, <strong style={{ color: "var(--pf-text)" }}>{formData.name}</strong>! We have received your message and sent a confirmation to your email.
        </p>
        <p className="mb-8 text-xs text-green-400 font-semibold animate-pulse">
          Redirecting to WhatsApp to chat with our team...
        </p>
        <div className="flex w-full max-w-xs flex-col gap-4">
          <button
            onClick={() => window.open(whatsappUrl, "_blank")}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-[#25D366]/20 transition-all hover:brightness-110 active:scale-95"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Send WhatsApp Message
          </button>
          <button
            onClick={() => setSuccess(false)}
            className="flex items-center justify-center rounded-xl border px-6 py-4 text-sm font-semibold transition-all hover:opacity-80 active:scale-95"
            style={{
              border: "1px solid var(--pf-border)",
              background: "var(--pf-surface)",
              color: "var(--pf-text-secondary)",
            }}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: "var(--pf-text)" }}>
          Get in Touch
        </h1>
        <p className="mt-2 text-sm sm:text-base" style={{ color: "var(--pf-text-secondary)" }}>
          Fill out the form below and we&apos;ll help plan your perfect celebration.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 rounded-[1.5rem] border p-4 shadow-xl backdrop-blur-xl sm:gap-6 sm:p-8"
        style={{
          border: "1px solid var(--pf-border)",
          background: "var(--pf-surface)",
        }}
      >
        {submitError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-400">
            {submitError}
          </div>
        )}

        {/* Full Name */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
            Full Name *
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Priyan Sharma"
            className="rounded-xl border px-4 py-3 text-sm outline-none transition-all"
            style={{
              background: "var(--pf-bg)",
              color: "var(--pf-text)",
              border: errors.name ? "1px solid rgba(239,68,68,0.5)" : "1px solid var(--pf-border)",
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "var(--pf-accent)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = errors.name ? "rgba(239,68,68,0.5)" : "var(--pf-border)"; }}
          />
          {errors.name && <span className="text-xs text-red-500 font-medium">{errors.name}</span>}
        </div>

        {/* Phone */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
            Phone Number *
          </label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="e.g. 98765 43210 or +91 98765 43210"
            className="rounded-xl border px-4 py-3 text-sm outline-none transition-all"
            style={{
              background: "var(--pf-bg)",
              color: "var(--pf-text)",
              border: errors.phone ? "1px solid rgba(239,68,68,0.5)" : "1px solid var(--pf-border)",
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "var(--pf-accent)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = errors.phone ? "rgba(239,68,68,0.5)" : "var(--pf-border)"; }}
          />
          {errors.phone && <span className="text-xs text-red-500 font-medium">{errors.phone}</span>}
        </div>

        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
            Email Address *
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="e.g. priyan@example.com"
            className="rounded-xl border px-4 py-3 text-sm outline-none transition-all"
            style={{
              background: "var(--pf-bg)",
              color: "var(--pf-text)",
              border: errors.email ? "1px solid rgba(239,68,68,0.5)" : "1px solid var(--pf-border)",
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "var(--pf-accent)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = errors.email ? "rgba(239,68,68,0.5)" : "var(--pf-border)"; }}
          />
          {errors.email && <span className="text-xs text-red-500 font-medium">{errors.email}</span>}
        </div>

        {/* ── What Are You Celebrating? — Searchable selector ── */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
            What Are You Celebrating?
          </label>
          <CelebrationSelector
            categories={categories}
            value={formData.category}
            customValue={customCelebration}
            onSelect={(name) => {
              setFormData((previous) => ({ ...previous, category: name }));
              if (name) setCustomCelebration("");
            }}
            onCustomChange={(value) => {
              setCustomCelebration(value);
              if (value) setFormData((previous) => ({ ...previous, category: "" }));
            }}
          />
        </div>

        {/* Event Date — min 2 days from today */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
            Event Date
          </label>
          <input
            type="date"
            name="eventDate"
            min={minDate}
            value={formData.eventDate}
            onChange={handleChange}
            className="rounded-xl border px-4 py-3 text-sm outline-none transition-all [color-scheme:dark]"
            style={{
              background: "var(--pf-bg)",
              color: "var(--pf-text)",
              border: errors.eventDate ? "1px solid rgba(239,68,68,0.5)" : "1px solid var(--pf-border)",
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "var(--pf-accent)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = errors.eventDate ? "rgba(239,68,68,0.5)" : "var(--pf-border)"; }}
          />
          {errors.eventDate && <span className="text-xs text-red-500 font-medium">{errors.eventDate}</span>}
          {minDate && !errors.eventDate && (
            <p className="text-[11px]" style={{ color: "var(--pf-text-muted)" }}>
              Earliest available: {new Date(minDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
            </p>
          )}
        </div>

        {/* Time Picker (visible when date is set) */}
        {formData.eventDate && (
          <TimePicker value={formData.eventTime} onChange={handleTimeChange} />
        )}

        {/* Event Address */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
            Event Address
          </label>
          <input
            type="text"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="e.g. Sector V, Salt Lake, Kolkata"
            className="rounded-xl border px-4 py-3 text-sm outline-none transition-all"
            style={{
              background: "var(--pf-bg)",
              color: "var(--pf-text)",
              border: "1px solid var(--pf-border)",
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "var(--pf-accent)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = "var(--pf-border)"; }}
          />
        </div>

        {/* Message */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
            Message *
          </label>
          <textarea
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Tell us about the decoration requirements, special theme requests..."
            rows={4}
            className="rounded-xl border px-4 py-3 text-sm outline-none transition-all resize-none"
            style={{
              background: "var(--pf-bg)",
              color: "var(--pf-text)",
              border: errors.message ? "1px solid rgba(239,68,68,0.5)" : "1px solid var(--pf-border)",
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "var(--pf-accent)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = errors.message ? "rgba(239,68,68,0.5)" : "var(--pf-border)"; }}
          />
          {errors.message && <span className="text-xs text-red-500 font-medium">{errors.message}</span>}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="pf-btn pf-btn-primary group relative mt-2 w-full overflow-hidden rounded-xl py-4 text-sm disabled:pointer-events-none disabled:opacity-70"
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <svg className="h-5 w-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Sending Enquiry...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Send Message &amp; Connect on WhatsApp
              <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </span>
          )}
        </button>
      </form>
    </div>
  );
}
