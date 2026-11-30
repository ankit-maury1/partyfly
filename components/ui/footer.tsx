// Server Component — no client state needed
import Link from "next/link";
import { getWhatsAppUrlSimple, getPhoneUrl, getPhoneDisplay } from "@/config/site-config";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Themes", href: "/themes" },
  { label: "About Us", href: "/about" },
  { label: "FAQs", href: "/faq" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact Us", href: "/contact" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cancellation Policy", href: "/cancellation" },
  { label: "Service Delivery", href: "/delivery-policy" },
];

const serviceLinks = [
  { label: "Birthday Decorations", href: "/services?category=birthday" },
  { label: "Wedding Decor", href: "/services?category=wedding" },
  { label: "Kids Themes", href: "/themes#kids-themes" },
  { label: "Photography", href: "/services?category=photography" },
];

export default function Footer({ config }: { config: any }) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="relative overflow-hidden"
      data-theme="dark"
      style={{ background: "var(--pf-footer-bg, #1C1D24)" }}
    >
      {/* Top gradient accent line */}
      <div
        className="h-px w-full"
        style={{
          background:
            "linear-gradient(to right, transparent, var(--pf-gradient-start), var(--pf-gradient-mid), var(--pf-gradient-end), transparent)",
        }}
      />

      <div className="mx-auto max-w-7xl px-5 pb-6 pt-10 sm:px-8 sm:pt-14 lg:px-12">
        <div className="relative mb-12 flex flex-col gap-6 overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.045] px-6 py-7 shadow-2xl shadow-black/20 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full bg-[var(--pf-gradient-end)]/20 blur-3xl" />
          <div className="max-w-xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--pf-gradient-end)]">PartyFly Kolkata</p>
            <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">Make your next celebration memorable.</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/55">A thoughtful event experience, designed around your people and your moment.</p>
          </div>
          <Link
            href="/contact"
            className="relative inline-flex w-fit items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-bold text-[#130B18] shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-white/90"
          >
            Plan your event
            <svg className="ml-2 h-4 w-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
        {/* ── Grid ──────────────────────────────────────────── */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2 text-xl font-extrabold text-white">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg
                           bg-linear-to-br from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)]
                           text-sm font-black text-white shadow-lg"
              >
                P
              </span>
              Party
              <span className="bg-linear-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)] bg-clip-text text-transparent">
                Fly
              </span>
            </Link>
            <p
              className="mt-4 max-w-xs text-sm leading-relaxed"
              style={{ color: "var(--pf-footer-text)" }}
            >
              Crafting unforgettable event experiences in Kolkata. From
              intimate celebrations to grand affairs, we make every moment magical.
            </p>

            {/* Social Icons */}
            <div className="mt-6 flex items-center gap-3">
              {/* Instagram */}
              {config?.social?.instagram && (
                <a
                  href={config.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-9 w-9 items-center justify-center rounded-full
                           border border-white/10 bg-white/5
                           transition-all duration-300
                           hover:border-pink-500/40 hover:bg-pink-500/10 hover:text-pink-400"
                  style={{ color: "var(--pf-footer-muted)" }}
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                  </svg>
                </a>
              )}

              {/* Facebook */}
              {config?.social?.facebook && (
                <a
                  href={config.social.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-full
                           border border-white/10 bg-white/5
                           transition-all duration-300
                           hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-blue-400"
                  style={{ color: "var(--pf-footer-muted)" }}
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
              )}


              {/* WhatsApp */}
              {getWhatsAppUrlSimple(config) && (
                <a
                  href={getWhatsAppUrlSimple(config)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="flex h-9 w-9 items-center justify-center rounded-full
                             border border-white/10 bg-white/5
                             transition-all duration-300
                             hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-400"
                  style={{ color: "var(--pf-footer-muted)" }}
                >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                </a>
              )}

              {/* YouTube */}
              {config?.social?.youtube && (
                <a
                  href={config.social.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="flex h-9 w-9 items-center justify-center rounded-full
                           border border-white/10 bg-white/5
                           transition-all duration-300
                           hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                  style={{ color: "var(--pf-footer-muted)" }}
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.495 6.205a3.007 3.007 0 00-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 00.527 6.205a31.247 31.247 0 00-.522 5.805 31.247 31.247 0 00.522 5.783 3.007 3.007 0 002.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 002.088-2.088 31.247 31.247 0 00.5-5.783 31.247 31.247 0 00-.5-5.805zM9.609 15.601V8.408l6.264 3.602z" />
                  </svg>
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/80">
              Quick Links
            </h3>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={`quick-${link.label}-${link.href}`}>
                  <Link
                    href={link.href}
                    className="text-sm transition-colors duration-300 hover:translate-x-1 hover:text-white"
                    style={{ color: "var(--pf-footer-text)" }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/80">
              Services
            </h3>
            <ul className="space-y-3">
              {serviceLinks.map((link) => (
                <li key={`service-${link.label}`}>
                  <Link
                    href={link.href}
                    className="text-sm transition-colors duration-300 hover:translate-x-1 hover:text-white"
                    style={{ color: "var(--pf-footer-text)" }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:pl-8">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/80">
              Contact Us
            </h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  style={{ color: "var(--pf-footer-muted)" }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <span
                  className="text-sm leading-relaxed"
                  style={{ color: "var(--pf-footer-text)" }}
                >
                  {config?.legal?.businessAddress || config?.brand?.location || "Kolkata, West Bengal"}
                </span>
              </li>
              {getPhoneDisplay(config) && (
                <li>
                <a
                  href={getPhoneUrl(config)}
                  className="flex items-center gap-3 text-sm transition-colors duration-300 hover:text-white"
                  style={{ color: "#C2C4D1" }}
                >
                  <svg
                    className="h-4 w-4 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    style={{ color: "#7A7C8E" }}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                  <span className="font-medium"> {getPhoneDisplay(config)}</span>
                </a>
                </li>
              )}
              {config?.contact?.email && (
                <li>
                <a
                  href={`mailto:${config?.contact?.email}`}
                  className="flex items-center gap-3 text-sm transition-colors duration-300 hover:text-white"
                  style={{ color: "var(--pf-footer-text)" }}
                >
                  <svg
                    className="h-4 w-4 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    style={{ color: "var(--pf-footer-muted)" }}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  {config?.contact?.email}
                </a>
                </li>
              )}
              {config?.legal?.grievanceOfficerName && (
                <li className="text-sm" style={{ color: "var(--pf-footer-text)" }}>
                  Grievance Officer: {config.legal.grievanceOfficerName}
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* ── Copyright ─────────────────────────────────────── */}
        <div className="mt-10 flex flex-col gap-2 border-t border-white/[0.1] pt-5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p className="text-xs" style={{ color: "var(--pf-footer-muted)" }}>
            © {currentYear} PartyFly. All rights reserved. Made in Kolkata.
          </p>
          <p className="text-xs" style={{ color: "var(--pf-footer-muted)" }}>
            {config?.legal?.operatorName && <>Operated by {config.legal.operatorName}. </>}
            Website developed &amp; managed by <Link className="text-white/70 hover:text-white" href="https://techparichay.com" target="_blank" rel="noopener noreferrer">TechParichay AI Labs Pvt. Ltd.</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}