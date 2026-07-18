"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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

export default function ContactForm({ categories, whatsappNumber }: ContactFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    category: "",
    eventDate: "",
    address: "",
    message: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  // Category Search / Dropdown state
  const [catSearch, setCatSearch] = useState("");
  const [isCatDropdownOpen, setIsCatDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCatDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    setSubmitError("");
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
    if (!formData.message.trim()) newErrors.message = "Message is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setSubmitError("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit. Please try again.");
      }

      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (data.whatsappUrl) {
        setWhatsappUrl(data.whatsappUrl);
        // Small delay so success screen shows first
        setTimeout(() => {
          window.open(data.whatsappUrl, "_blank");
        }, 1500);
      }
    } catch (err: any) {
      setSubmitError(err.message || "A network error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(catSearch.toLowerCase())
  );

  const handleSelectCategory = (name: string) => {
    setFormData((prev) => ({ ...prev, category: name }));
    setCatSearch(name);
    setIsCatDropdownOpen(false);
    if (errors.category) {
      setErrors((prev) => ({ ...prev, category: "" }));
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
        <h2 className="mb-3 text-3xl font-extrabold text-[var(--pf-text)]">Message Sent Successfully! 🎉</h2>
        <p className="mx-auto mb-2 max-w-md text-base leading-relaxed text-[var(--pf-text-secondary)]">
          Thank you, <strong className="text-[var(--pf-text)]">{formData.name}</strong>! We have received your message and sent a confirmation to your email.
        </p>
        <p className="mb-8 text-xs text-green-400 font-semibold animate-pulse">
          ↗ Redirecting to WhatsApp to chat with our team...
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
            className="flex items-center justify-center rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-6 py-4 text-sm font-semibold text-[var(--pf-text-secondary)] transition-all hover:bg-[var(--pf-surface-hover)] active:scale-95"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-black tracking-tight text-[var(--pf-text)] sm:text-4xl">
          Get in Touch
        </h1>
        <p className="mt-2 text-sm text-[var(--pf-text-secondary)] sm:text-base">
          Fill out the form below and we'll help plan your perfect celebration.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-6 shadow-xl backdrop-blur-xl sm:p-8">
        {submitError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-400">
            {submitError}
          </div>
        )}

        {/* 1 Input Field in a Row as requested */}
        
        {/* Full Name */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
            Full Name *
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Priyan Sharma"
            className="rounded-xl border bg-black/5 dark:bg-black/20 px-4 py-3 text-sm text-[var(--pf-text)] placeholder-[var(--pf-text-muted)] outline-none transition-all border-[var(--pf-border)] focus:border-[var(--pf-accent)] focus:bg-transparent"
          />
          {errors.name && <span className="text-xs text-red-500 font-medium">{errors.name}</span>}
        </div>

        {/* Phone Number */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
            Phone Number *
          </label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="e.g. 9876543210"
            className="rounded-xl border bg-black/5 dark:bg-black/20 px-4 py-3 text-sm text-[var(--pf-text)] placeholder-[var(--pf-text-muted)] outline-none transition-all border-[var(--pf-border)] focus:border-[var(--pf-accent)] focus:bg-transparent"
          />
          {errors.phone && <span className="text-xs text-red-500 font-medium">{errors.phone}</span>}
        </div>

        {/* Email Address */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
            Email Address *
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="e.g. priyan@example.com"
            className="rounded-xl border bg-black/5 dark:bg-black/20 px-4 py-3 text-sm text-[var(--pf-text)] placeholder-[var(--pf-text-muted)] outline-none transition-all border-[var(--pf-border)] focus:border-[var(--pf-accent)] focus:bg-transparent"
          />
          {errors.email && <span className="text-xs text-red-500 font-medium">{errors.email}</span>}
        </div>

        {/* Dynamic searchable Select dropdown for Category */}
        <div className="flex flex-col gap-1.5 relative" ref={dropdownRef}>
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
            What are you celebrating?
          </label>
          <div className="relative">
            <input
              type="text"
              value={catSearch}
              onFocus={() => setIsCatDropdownOpen(true)}
              onChange={(e) => {
                setCatSearch(e.target.value);
                setIsCatDropdownOpen(true);
                // Also set original form value as backup
                setFormData((prev) => ({ ...prev, category: e.target.value }));
              }}
              placeholder="Search or select an event category..."
              className="w-full rounded-xl border bg-black/5 dark:bg-black/20 px-4 py-3 pr-10 text-sm text-[var(--pf-text)] placeholder-[var(--pf-text-muted)] outline-none transition-all border-[var(--pf-border)] focus:border-[var(--pf-accent)] focus:bg-transparent"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none text-[var(--pf-text-secondary)]">
              <svg className={`h-4 w-4 transition-transform duration-200 ${isCatDropdownOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Search Dropdown Panel */}
          {isCatDropdownOpen && (
            <div
              className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 rounded-xl border border-[var(--pf-border)] shadow-2xl max-h-60 overflow-y-auto"
              style={{ background: "var(--pf-bg)" }}
            >
              {filteredCategories.length > 0 ? (
                <div className="p-1 flex flex-col">
                  {filteredCategories.map((cat) => (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.name)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm text-[var(--pf-text)] hover:bg-[var(--pf-surface-hover)] transition-colors"
                    >
                      <span className="text-base shrink-0">📂</span>
                      <span className="font-medium">{cat.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-3 text-sm text-[var(--pf-text-secondary)] text-center">
                  Press enter to use "{catSearch}"
                </div>
              )}
            </div>
          )}
        </div>

        {/* Event Date */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
            Event Date
          </label>
          <input
            type="date"
            name="eventDate"
            value={formData.eventDate}
            onChange={handleChange}
            className="rounded-xl border bg-black/5 dark:bg-black/20 px-4 py-3 text-sm text-[var(--pf-text)] outline-none transition-all border-[var(--pf-border)] focus:border-[var(--pf-accent)] focus:bg-transparent [color-scheme:dark]"
          />
        </div>

        {/* Event Address */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
            Event Address
          </label>
          <input
            type="text"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="e.g. Sector V, Salt Lake, Kolkata"
            className="rounded-xl border bg-black/5 dark:bg-black/20 px-4 py-3 text-sm text-[var(--pf-text)] placeholder-[var(--pf-text-muted)] outline-none transition-all border-[var(--pf-border)] focus:border-[var(--pf-accent)] focus:bg-transparent"
          />
        </div>

        {/* Message */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--pf-text-secondary)]">
            Message *
          </label>
          <textarea
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Tell us about the decoration requirements, special theme requests..."
            rows={4}
            className="rounded-xl border border-[var(--pf-border)] bg-black/5 dark:bg-black/20 px-4 py-3 text-sm text-[var(--pf-text)] placeholder-[var(--pf-text-muted)] outline-none transition-all resize-none focus:border-[var(--pf-accent)] focus:bg-transparent"
          />
          {errors.message && <span className="text-xs text-red-500 font-medium">{errors.message}</span>}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="group relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-linear-to-r from-fuchsia-500 to-pink-600 py-4 text-sm font-bold text-white shadow-xl shadow-fuchsia-500/20 transition-all hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-70 mt-2"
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
              Send Message & Connect on WhatsApp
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
