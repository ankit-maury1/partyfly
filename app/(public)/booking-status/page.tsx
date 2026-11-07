"use client";

import { FormEvent, useState } from "react";

type BookingStatus = {
  reference: string;
  serviceName: string;
  bookingDate: string;
  status: string;
  submittedAt: string;
};

const statusLabels: Record<string, string> = {
  Pending: "Request received",
  Confirmed: "Confirmed",
  Cancelled: "Cancelled",
};

export default function BookingStatusPage() {
  const [reference, setReference] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("reference")?.toUpperCase() || "";
  });
  const [booking, setBooking] = useState<BookingStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setBooking(null);

    try {
      const response = await fetch(
        `/api/bookings/status?reference=${encodeURIComponent(reference)}`,
        { cache: "no-store" }
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Unable to find your booking.");
      setBooking(payload.booking);
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : "Unable to find your booking.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl items-center px-4 py-12 sm:px-8">
      <section className="glass-panel w-full rounded-[2rem] p-6 sm:p-10">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-pf-accent">
          Booking support
        </p>
        <h1 className="text-3xl font-black text-pf-text sm:text-4xl">Track your request</h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-pf-text-secondary">
          Enter the reference shared after you submitted your booking request. Your private contact details are never shown here.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="booking-reference">Booking reference</label>
          <input
            id="booking-reference"
            value={reference}
            onChange={(event) => setReference(event.target.value.toUpperCase())}
            placeholder="PF-XXXXXXXXXX"
            className="pf-input flex-1 font-mono uppercase"
            maxLength={13}
            required
          />
          <button type="submit" disabled={loading} className="pf-btn pf-btn-primary min-h-12 sm:px-6">
            {loading ? "Checking..." : "Check status"}
          </button>
        </form>

        {error && <p className="mt-4 text-sm font-medium text-red-500" role="alert">{error}</p>}

        {booking && (
          <div className="mt-8 rounded-2xl border border-pf-border bg-pf-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-pf-text-muted">Reference</p>
                <p className="mt-1 font-mono font-bold text-pf-accent">{booking.reference}</p>
              </div>
              <span className="rounded-full bg-pf-accent-soft px-3 py-1 text-xs font-bold text-pf-accent">
                {statusLabels[booking.status] || booking.status}
              </span>
            </div>
            <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-pf-text-muted">Package</dt>
                <dd className="mt-1 font-semibold text-pf-text">{booking.serviceName}</dd>
              </div>
              <div>
                <dt className="text-pf-text-muted">Event date</dt>
                <dd className="mt-1 font-semibold text-pf-text">
                  {new Date(booking.bookingDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </dd>
              </div>
            </dl>
            <p className="mt-6 border-t border-pf-border pt-4 text-xs leading-relaxed text-pf-text-secondary">
              This is a booking request, not a confirmed appointment. Our team will contact you to confirm availability and final details.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
