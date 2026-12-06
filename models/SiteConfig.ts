import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISiteConfig extends Document {
  brand: {
    name: string;
    namePart1: string;
    namePart2: string;
    logoLetter: string;
    tagline: string;
    location: string;
  };
  contact: {
    whatsapp: {
      number: string;
      displayNumber: string;
      defaultMessage: string;
    };
    email: string;
    phone: string;
  };
  legal?: {
    developerName: string;
    operatorName: string;
    businessAddress: string;
    grievanceOfficerName: string;
    grievanceEmail: string;
    grievancePhone: string;
    supportHours: string;
  };
  social: {
    instagram: string;
    facebook: string;
    youtube: string;
  };
  seo: {
    title: string;
    description: string;
    keywords: string;
  };
  hero: {
    badge: string;
    heading: string;
    headingHighlight: string;
    description: string;
    primaryCta: {
      label: string;
      href: string;
    };
    secondaryCta: {
      label: string;
    };
  };
  categoriesSection: {
    heading: string;
    subtitle: string;
  };
  featuredSection: {
    label: string;
    heading: string;
    ctaLabel: string;
    ctaHref: string;
    maxItems: number;
  };
  howItWorks: {
    heading: string;
    subtitle: string;
    steps: Array<{
      step: string;
      title: string;
      description: string;
      icon: string;
    }>;
  };
  stats: Array<{
    label: string;
    value: string;
  }>;
  testimonialsSection: {
    heading: string;
    subtitle: string;
  };
  ctaBanner: {
    heading: string;
    description: string;
    ctaLabel: string;
  };
  policies: {
    privacy: string;
    terms: string;
    cancellation: string;
    delivery: string;
  };
  maintenance?: {
    isDown: boolean;
    message: string;
    updatedAt?: Date | null;
    updatedBy?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const SiteConfigSchema: Schema = new Schema<ISiteConfig>(
  {
    brand: {
      name: { type: String, default: "Party Fly Kolkata Balloon Decoration & Photography" },
      namePart1: { type: String, default: "Party" },
      namePart2: { type: String, default: "Fly" },
      logoLetter: { type: String, default: "P" },
      tagline: { type: String, default: "Premium Event Decorations" },
      location: { type: String, default: "Kolkata" },
    },
    contact: {
      whatsapp: {
        number: { type: String, default: "" },
        displayNumber: { type: String, default: "" },
        defaultMessage: { type: String, default: "Hi! I want to book a decoration." },
      },
      email: { type: String, default: "hello@partyfly.in" },
      phone: { type: String, default: "" },
    },
    legal: {
      developerName: { type: String, default: "" },
      operatorName: { type: String, default: "" },
      businessAddress: { type: String, default: "" },
      grievanceOfficerName: { type: String, default: "" },
      grievanceEmail: { type: String, default: "" },
      grievancePhone: { type: String, default: "" },
      supportHours: { type: String, default: "" },
    },
    social: {
      instagram: { type: String, default: "https://instagram.com/partyfly" },
      facebook: { type: String, default: "https://facebook.com/partyfly" },
      youtube: { type: String, default: "https://youtube.com/@partyfly" },
    },
    seo: {
      title: { type: String, default: "PartyFly | Premium Event Decorations in Kolkata" },
      description: { type: String, default: "Kolkata's premier event decoration platform. We craft stunning experiences for birthdays, anniversaries, weddings, and special moments." },
      keywords: { type: String, default: "event decoration, birthday party, Kolkata events, PartyFly, wedding decor, baby shower" },
    },
    hero: {
      badge: { type: String, default: "Kolkata's Premium Decor" },
      heading: { type: String, default: "Turn Your Special Moments into" },
      headingHighlight: { type: String, default: "Masterpieces" },
      description: { type: String, default: "From intimate birthdays to grand weddings, we craft stunning, Instagram-worthy experiences that you'll remember forever." },
      primaryCta: {
        label: { type: String, default: "Explore Services" },
        href: { type: String, default: "/services" },
      },
      secondaryCta: {
        label: { type: String, default: "Book via WhatsApp" },
      },
    },
    categoriesSection: {
      heading: { type: String, default: "What Are You Celebrating?" },
      subtitle: { type: String, default: "Choose from our curated themes or customize your own." },
    },
    featuredSection: {
      label: { type: String, default: "Handpicked for you" },
      heading: { type: String, default: "Featured Services" },
      ctaLabel: { type: String, default: "View All Services" },
      ctaHref: { type: String, default: "/services" },
      maxItems: { type: Number, default: 3 },
    },
    howItWorks: {
      heading: { type: String, default: "How It Works" },
      subtitle: { type: String, default: "Three simple steps to your perfect celebration." },
      steps: [
        {
          step: { type: String },
          title: { type: String },
          description: { type: String },
          icon: { type: String },
        },
      ],
    },
    stats: [
      {
        label: { type: String },
        value: { type: String },
      },
    ],
    testimonialsSection: {
      heading: { type: String, default: "Client Love" },
      subtitle: { type: String, default: "Don't just take our word for it." },
    },
    ctaBanner: {
      heading: { type: String, default: "Ready to plan your dream event?" },
      description: { type: String, default: "Contact us today for a free consultation and let's bring your vision to life." },
      ctaLabel: { type: String, default: "Chat on WhatsApp" },
    },
    policies: {
      privacy: { type: String, default: "" },
      terms: { type: String, default: "" },
      cancellation: { type: String, default: "" },
      delivery: { type: String, default: "" },
    },
    maintenance: {
      isDown: { type: Boolean, default: false },
      message: {
        type: String,
        default: "This website is taken down please visit again soon",
      },
      updatedAt: { type: Date, default: null },
      updatedBy: { type: String, default: "" },
    },
  },
  {
    timestamps: true,
  }
);

const SiteConfigModel: Model<ISiteConfig> = mongoose.models.SiteConfig || mongoose.model<ISiteConfig>("SiteConfig", SiteConfigSchema);

export default SiteConfigModel;
