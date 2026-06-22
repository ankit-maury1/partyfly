// ═══════════════════════════════════════════════════════
// PARTYFLY — Site Configuration
// Single source of truth for all site-wide content.
// Change text, numbers, or links here — they reflect everywhere.
// ═══════════════════════════════════════════════════════

export const siteConfig = {
  // ── Brand ────────────────────────────────────────────
  brand: {
    name: "Party Fly Kolkata Balloon Decoration & Photography",
    namePart1: "Party",
    namePart2: "Fly",
    logoLetter: "P",
    tagline: "Premium Event Decorations",
    location: "Kolkata",
  },

  // ── Contact ──────────────────────────────────────────
  contact: {
    whatsapp: {
      number: "918318238708",
      displayNumber: "+91 83182 38708",
      defaultMessage: "Hi! I want to book a decoration.",
    },
    email: "hello@partyfly.in",
    phone: "+918318238708",
  },

  // ── Social Links ─────────────────────────────────────
  social: {
    instagram: "https://instagram.com/partyfly",
    facebook: "https://facebook.com/partyfly",
    youtube: "https://youtube.com/@partyfly",
  },

  // ── SEO Defaults ─────────────────────────────────────
  seo: {
    title: "PartyFly | Premium Event Decorations in Kolkata",
    description:
      "Kolkata's premier event decoration platform. We craft stunning experiences for birthdays, anniversaries, weddings, and special moments.",
    keywords:
      "event decoration, birthday party, Kolkata events, PartyFly, wedding decor, baby shower",
  },

  // ── Navigation ───────────────────────────────────────
  navLinks: [
    { label: "Home", href: "/" },
    { label: "Services", href: "/services" },
    { label: "Themes", href: "/themes" },
    { label: "Contact", href: "#contact" },
  ],

  // ── Hero Section ─────────────────────────────────────
  hero: {
    badge: "Kolkata's Premium Decor",
    heading: "Turn Your Special Moments into",
    headingHighlight: "Masterpieces",
    description:
      "From intimate birthdays to grand weddings, we craft stunning, Instagram-worthy experiences that you'll remember forever.",
    primaryCta: {
      label: "Explore Services",
      href: "/services",
    },
    secondaryCta: {
      label: "Book via WhatsApp",
      // href is generated dynamically from contact.whatsapp
    },
  },

  // ── Categories Section ───────────────────────────────
  categoriesSection: {
    heading: "What Are You Celebrating?",
    subtitle: "Choose from our curated themes or customize your own.",
  },

  // ── Featured Services Section ────────────────────────
  featuredSection: {
    label: "Handpicked for you",
    heading: "Featured Services",
    ctaLabel: "View All Services",
    ctaHref: "/services",
    maxItems: 3,
  },

  // ── How It Works Section ─────────────────────────────
  howItWorks: {
    heading: "How It Works",
    subtitle: "Three simple steps to your perfect celebration.",
    steps: [
      {
        step: "01",
        title: "Browse & Select",
        description:
          "Explore our curated themes and select the perfect decor package for your event.",
        icon: "🔍",
      },
      {
        step: "02",
        title: "Book via WhatsApp",
        description:
          "Confirm your date, share specific requirements, and complete booking directly.",
        icon: "💬",
      },
      {
        step: "03",
        title: "We Decorate, You Celebrate",
        description:
          "Our expert team arrives on time, sets up the magic, and ensures a flawless experience.",
        icon: "✨",
      },
    ],
  },

  // ── Stats / Trust Section ────────────────────────────
  stats: [
    { label: "Happy Clients", value: "500+" },
    { label: "Unique Themes", value: "50+" },
    { label: "Star Rating", value: "4.9/5" },
    { label: "Satisfaction", value: "100%" },
  ],

  // ── Testimonials Section ─────────────────────────────
  testimonialsSection: {
    heading: "Client Love",
    subtitle: "Don't just take our word for it.",
  },

  // ── CTA Banner ───────────────────────────────────────
  ctaBanner: {
    heading: "Ready to plan your dream event?",
    description:
      "Contact us today for a free consultation and let's bring your vision to life.",
    ctaLabel: "Chat on WhatsApp",
  },
} as const;

// ── Helper: Generate WhatsApp URL ──────────────────────
export function getWhatsAppUrl(customMessage?: string): string {
  const { number, defaultMessage } = siteConfig.contact.whatsapp;
  const message = customMessage ?? defaultMessage;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

// ── Helper: Generate WhatsApp URL (no message) ─────────
export function getWhatsAppUrlSimple(): string {
  return `https://wa.me/${siteConfig.contact.whatsapp.number}`;
}

// ── Helper: Generate tel: link ─────────────────────────
export function getPhoneUrl(): string {
  return `tel:${siteConfig.contact.phone}`;
}

export type SiteConfig = typeof siteConfig;
