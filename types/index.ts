/**
 * Common TypeScript types and interfaces for the PartyFly application
 * This replaces scattered `any` types with proper type safety
 */

// ==================== Database Models ====================

export interface ITheme {
  _id: string;
  name: string;
  slug: string;
  shortId?: string;
  imageUrl: string;
  imageDeleteUrl?: string;
  altText?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSize?: number;
  description?: string;
  gender?: "boy" | "girl" | "both";
  isActive: boolean;
  order?: number;
  count?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICategory {
  _id: string;
  name: string;
  slug: string;
  shortId?: string;
  imageUrl?: string;
  description?: string;
  icon?: string;
  count?: number;
  isActive: boolean;
  order?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IService {
  _id: string;
  title: string;
  slug: string;
  shortId?: string;
  imageUrl: string;
  imageDeleteUrl?: string;
  description: string;
  category?: string | string[];
  theme?: string | string[];
  features: string[];
  priceActual: number;
  priceDiscounted: number;
  location?: string;
  isFeatured?: boolean;
  isActive: boolean;
  gallery?: Array<{ url: string; deleteUrl?: string }>;
  order?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IHeroImage {
  _id: string;
  url: string;
  title: string;
  order?: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ITestimonial {
  _id?: string;
  id?: string;
  name: string;
  review: string;
  rating?: number;
  serviceUsed?: string;
  profilePhotoUrl?: string;
  initials?: string;
  isGoogle?: boolean;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IBooking {
  _id?: string;
  serviceId: string;
  serviceName?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  bookingDate: Date;
  bookingTime?: string;
  location?: string;
  eventType?: string;
  guestCount?: number;
  budget?: number;
  additionalRequests?: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  totalAmount?: number;
  advancePayment?: number;
  paymentStatus?: "pending" | "partial" | "completed";
  notes?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface IPageView {
  _id?: string;
  path: string;
  referrer?: string;
  userAgent?: string;
  timestamp: Date;
}

export interface INotification {
  _id?: string;
  type: "booking" | "contact" | "review" | "order";
  title: string;
  message: string;
  relatedId?: string;
  read: boolean;
  createdAt: Date;
}

export interface ISiteConfig {
  _id: string;
  businessName?: string;
  businessPhone?: string;
  businessEmail?: string;
  businessAddress?: string;
  contact?: {
    whatsapp?: string | { number?: string; displayNumber?: string; defaultMessage?: string };
    phone?: string;
    email?: string;
  };
  legal?: {
    developerName?: string;
    operatorName?: string;
    businessAddress?: string;
    grievanceOfficerName?: string;
    grievanceEmail?: string;
    grievancePhone?: string;
    supportHours?: string;
  };
  businessHours?: {
    monday?: string;
    tuesday?: string;
    wednesday?: string;
    thursday?: string;
    friday?: string;
    saturday?: string;
    sunday?: string;
  };
  seo?: {
    title?: string;
    description?: string;
    keywords?: string;
  };
  hero?: {
    badge?: string;
    heading?: string;
    headingHighlight?: string;
    description?: string;
    primaryCta?: { label: string; href: string };
    secondaryCta?: { label: string; href?: string };
  };
  categoriesSection?: {
    title?: string;
    description?: string;
    heading?: string;
    subtitle?: string;
  };
  featuredSection?: {
    title?: string;
    description?: string;
    heading?: string;
    subtitle?: string;
    maxItems?: number;
    ctaHref?: string;
    ctaLabel?: string;
  };
  howItWorks?: {
    title?: string;
    steps?: Array<{ title: string; description: string; icon?: string }>;
  };
  stats?: Array<{ label: string; value: string }>;
  testimonialsSection?: {
    title?: string;
    description?: string;
    heading?: string;
    subtitle?: string;
  };
  ctaBanner?: {
    title?: string;
    heading?: string;
    description?: string;
    buttonLabel?: string;
    ctaLabel?: string;
  };
  policies?: {
    privacy?: string;
    terms?: string;
    cancellation?: string;
    delivery?: string;
  };
  socialLinks?: {
    whatsapp?: string | { number?: string; displayNumber?: string; defaultMessage?: string };
    instagram?: string;
    facebook?: string;
    youtube?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

// ==================== API Response Types ====================

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
  status?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface GoogleReview {
  id?: string;
  author_name: string;
  profile_photo_url?: string;
  rating: number;
  text?: string;
  relative_time_description?: string;
}

export interface GooglePlaceData {
  rating?: number;
  user_ratings_total?: number;
  reviews?: GoogleReview[];
}

// ==================== Component Props Types ====================

export interface CarouselImage {
  url: string;
  title: string;
}

export interface ServiceCardProps {
  service: IService;
  variant?: "compact" | "full";
}

export interface HeroData {
  badge: string;
  heading: string;
  headingHighlight: string;
  description: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href?: string };
}

export interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  service?: string;
  message: string;
  eventDate?: string;
  location?: string;
}

// ==================== Analytics Types ====================

export interface AnalyticsData {
  viewCount: number;
  bookingCount: number;
  totalRevenue?: number;
  topServices?: Array<{ name: string; count: number }>;
  topPages?: Array<{ path: string; views: number }>;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface BookingStats {
  total: number;
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
}

// ==================== Admin Types ====================

export interface AdminUser {
  _id?: string;
  email: string;
  passwordHash: string;
  role?: "admin" | "super-admin";
  lastLogin?: Date;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AdminSession {
  userId: string;
  email: string;
  role: "admin" | "super-admin";
  expiresAt: Date;
}

// ==================== UI State Types ====================

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "warning" | "info";
  message: string;
  duration?: number;
}

export interface Modal {
  isOpen: boolean;
  title?: string;
  content?: React.ReactNode;
  onClose?: () => void;
  onConfirm?: () => void;
}

// ==================== Utility Types ====================

export type ServiceFilterOptions = {
  category?: string;
  theme?: string;
  minPrice?: number;
  maxPrice?: number;
  isFeatured?: boolean;
};

export type SortOrder = "asc" | "desc";

export type ImageFormat = "webp" | "avif" | "jpeg" | "png";

// ==================== Error Types ====================

export class ValidationError extends Error {
  constructor(
    public field: string,
    public value: any,
    message?: string
  ) {
    super(message || `Validation error for field: ${field}`);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends Error {
  constructor(
    public resource: string,
    public id: string
  ) {
    super(`${resource} with id ${id} not found`);
    this.name = "NotFoundError";
  }
}

export class AuthenticationError extends Error {
  constructor(message = "Authentication required") {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends Error {
  constructor(message = "Insufficient permissions") {
    super(message);
    this.name = "AuthorizationError";
  }
}
