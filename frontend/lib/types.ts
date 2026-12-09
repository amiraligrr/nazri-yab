export type ReportType = "nazri" | "mokeb" | "salavati" | "other";
export type FoodCategory = "hot_meal" | "breakfast" | "dessert" | "drink" | "other";
export type Ownership = "own" | "not_own" | "unsure";
export type ReportStatus = "pending" | "approved" | "rejected" | "needs_revision" | "expired";

export interface ApiErrorBody {
  code: string;
  message: string;
  fields?: Record<string, string>;
  hint?: string;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: {
    pagination?: PaginationMeta;
    [key: string]: unknown;
  };
  error?: ApiErrorBody;
}

export interface Province {
  id: number;
  name: string;
  slug: string;
}

export interface City {
  id: number;
  province_id: number;
  name: string;
  slug: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface ReportSummary {
  public_id: string;
  title: string;
  menu: string;
  report_type: ReportType;
  food_category: FoodCategory;
  city: string | null;
  province: string | null;
  address: string;
  latitude: number;
  longitude: number;
  starts_at: string;
  ends_at: string;
  distance_km: number | null;
  image_url: string | null;
}

export interface ReportImage {
  id: number;
  url: string;
  width: number;
  height: number;
}

export interface StatusHistory {
  from_status: ReportStatus | null;
  to_status: ReportStatus;
  actor_type: "user" | "admin" | "system";
  reason: string | null;
  created_at: string;
}

export interface ReportDetail extends Omit<ReportSummary, "city" | "province"> {
  description: string | null;
  ownership: Ownership;
  province: { id: number; name: string };
  city: { id: number; name: string };
  status: ReportStatus;
  is_active: boolean;
  image_urls: string[];
  images: ReportImage[];
  view_count: number;
  created_at: string;
  rejection_reason?: string | null;
  moderation_status?: "clean" | "flagged";
  history?: StatusHistory[];
  closure_request?: {
    public_id: string;
    status: "pending" | "approved" | "rejected";
    created_at: string;
    reviewed_at: string | null;
    review_note: string | null;
  } | null;
}

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  age: number;
  phone?: string;
  phone_verified: boolean;
  province: { id: number; name: string | null };
  city: { id: number; name: string | null };
  created_at: string;
  last_active_at: string | null;
}

export interface Session {
  id: number;
  device_label: string | null;
  platform: "android" | "web" | "unknown";
  app_version: string | null;
  created_at: string;
  last_used_at: string;
  expires_at: string;
  current?: boolean;
}

export interface SupportMessage {
  public_id: string;
  subject: string;
  message: string;
  status: "open" | "answered" | "closed";
  reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export interface Donation {
  public_id: string;
  store: "myket" | "bazaar";
  verification_method?: string | null;
  amount_toman: number;
  status: "pending" | "verified" | "failed" | "refunded";
  provider: "myket";
  display_name: string | null;
  show_name: boolean;
  created_at: string;
  verified_at: string | null;
  receipt: string | null;
}

export interface Advertisement {
  id: number;
  title: string;
  image_url: string;
  target_url: string | null;
  placement: string;
  starts_at: string;
  ends_at: string;
}

export interface PublicSettings {
  brand: {
    name: string;
    tagline: string;
    support_email: string;
    founder_name: string;
    founder_url: string;
    android_url: string;
    android_url_bazaar: string;
  };
  flags: {
    ads_enabled: boolean;
    public_stats: boolean;
    public_donation_sum: boolean;
  };
  map: { lat: number; lng: number; zoom: number };
  legal: { terms_version: string | null; privacy_version: string | null };
}

export interface PublicStats {
  enabled: boolean;
  users_count: number;
  active_reports: number;
  cities_count: number;
  supporters_count: number;
  donations_total_toman: number | null;
  updated_at: string;
}

export interface LegalDocument {
  type: "terms" | "privacy";
  version: string;
  title: string;
  body_md: string;
  updated_at: string;
}

export interface DonationProduct {
  store: "myket" | "bazaar";
  product_id: string;
  title: string;
  amount_toman: number;
}

export interface Supporter {
  display_name: string;
  show_amount: boolean;
  total_toman: number | null;
  donations_count: number;
}
