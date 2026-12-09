"use client";

import { API_BASE, api, getAdminToken, type RequestOptions } from "@/lib/api";
import { useApi, usePagedApi } from "@/lib/hooks";

export function useAdminApi<T>(path: string | null) {
  return useApi<T>(path, { auth: "admin" });
}

export function useAdminPage<T>(path: string | null) {
  return usePagedApi<T>(path, { auth: "admin" });
}

export async function adminApi<T>(path: string, options: Omit<RequestOptions, "auth"> = {}) {
  return api<T>(path, { ...options, auth: "admin" });
}

export async function downloadAdminFile(path: string, filename: string) {
  const token = getAdminToken();
  const response = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error("دریافت فایل انجام نشد.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export interface AdminProfile {
  id: number;
  username: string;
  display_name: string;
  role: string;
  last_login_at: string | null;
}

export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface DashboardData {
  range_days: number;
  users: { total: number; today: number; dau: number; mau: number; blocked: number };
  reports: {
    pending: number;
    approved: number;
    rejected: number;
    needs_revision: number;
    expired: number;
    total: number;
    flagged: number;
    active: number;
    today: number;
  };
  donations: {
    verified_count: number;
    verified_total_toman: number;
    today_count: number;
    today_total_toman: number;
    failed_count: number;
    supporters: number;
  };
  ads: { active: number; impressions: number; clicks: number };
  series: Record<string, { day: string; value: number }[]>;
  top_cities: { city: string; count: number }[];
  reports_by_type: { report_type: string; total: number }[];
  reports_by_food: { food_category: string; total: number }[];
  moderation?: { rules_active: number; blocked_events_30d: number; flagged_events_30d: number };
  support?: { open: number; answered: number };
  top_provinces?: { province: string; count: number }[];
  supporters?: { count: number; total: number };
}

export interface AdminReportRow {
  id: number;
  public_id: string;
  title: string;
  menu: string;
  report_type: string;
  status: string;
  moderation_status: string;
  province: string;
  city: string;
  address: string;
  starts_at: string;
  ends_at: string;
  created_at: string;
  user: { name: string; phone: string };
  images_count: number;
}

export interface AdminReportDetail {
  public_id: string;
  title: string;
  description: string | null;
  menu: string;
  report_type: string;
  ownership: string;
  food_category: string;
  province: { id: number; name: string };
  city: { id: number; name: string };
  address: string;
  latitude: number;
  longitude: number;
  starts_at: string;
  ends_at: string;
  status: string;
  moderation_status: string;
  moderation_summary: string | null;
  rejection_reason: string | null;
  is_active: boolean;
  image_urls: string[];
  images: { id: number; url: string; width: number; height: number }[];
  view_count: number;
  created_at: string;
  user: { id: number; first_name: string; last_name: string; phone: string; city: string; created_at: string };
  history: { from_status: string | null; to_status: string; actor_type: string; reason: string | null; created_at: string }[];
  closure_requests: {
    public_id: string;
    reason: string | null;
    status: string;
    created_at: string;
    reviewed_at: string | null;
    review_note: string | null;
    first_name: string;
    last_name: string;
  }[];
}

export interface AdminUserRow {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  age: number | null;
  status: string;
  phone_verified: boolean;
  province: string | null;
  city: string | null;
  reports_count: number | null;
  approved_count: number | null;
  donations_total: number | null;
  created_at: string;
  last_active_at: string | null;
}

export interface AdminDonationRow {
  id: number;
  provider: "myket" | "bazaar";
  verification_method: string | null;
  public_id: string;
  product_id: string;
  amount_toman: number;
  status: string;
  signature_verified: number | boolean;
  provider_order_id: string | null;
  show_name: number | boolean;
  show_amount: number | boolean;
  display_name: string | null;
  failure_reason: string | null;
  created_at: string;
  verified_at: string | null;
  first_name: string;
  last_name: string;
  phone: string;
}

export interface AdminAd {
  id: number;
  title: string;
  image_url: string;
  public_image_url: string;
  target_url: string | null;
  placement: string;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  impressions: number;
  clicks: number;
  created_at: string;
}

export interface AdminModerationRule {
  id: number;
  type: string;
  term: string;
  severity: string;
  category: string;
  note: string | null;
  is_active: number | boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminSupportRow {
  id: number;
  public_id: string;
  user_id: number | null;
  name: string | null;
  subject: string;
  message: string;
  status: string;
  created_at: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
}

export interface AdminSetting {
  key: string;
  value: string;
  is_public: boolean;
  updated_at: string;
}
