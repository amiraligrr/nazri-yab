import type { FoodCategory, ReportStatus, ReportType, Ownership } from "./types";

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  nazri: "نذری",
  mokeb: "موکب",
  salavati: "ایستگاه صلواتی",
  other: "سایر",
};

export const FOOD_LABELS: Record<FoodCategory, string> = {
  hot_meal: "غذای گرم",
  breakfast: "صبحانه",
  dessert: "دسر و شیرینی",
  drink: "نوشیدنی",
  other: "سایر",
};

export const FOOD_EMOJI: Record<FoodCategory, string> = {
  hot_meal: "🍲",
  breakfast: "🍞",
  dessert: "🍮",
  drink: "🫖",
  other: "🍽️",
};

export const OWNERSHIP_LABELS: Record<Ownership, string> = {
  own: "متعلق به خودم است",
  not_own: "متعلق به من نیست",
  unsure: "مطمئن نیستم",
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
  pending: "در انتظار بررسی",
  approved: "تأییدشده",
  rejected: "ردشده",
  needs_revision: "نیازمند اصلاح",
  expired: "پایان‌یافته",
};

export const STATUS_TONE: Record<ReportStatus, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  needs_revision: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  expired: "bg-stone-200 text-stone-700 dark:bg-stone-500/15 dark:text-stone-300",
};

export const REPORT_TYPE_TONE: Record<ReportType, string> = {
  nazri: "bg-brand/10 text-brand-strong dark:bg-brand/15",
  mokeb: "bg-accent/15 text-accent dark:bg-accent/20",
  salavati: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
  other: "bg-surface-2 text-muted",
};

export const PLACEMENT_LABELS: Record<string, string> = {
  landing: "لندینگ",
  web_home: "صفحه اصلی وب",
  web_support: "صفحه حمایت وب",
  app_home: "صفحه اصلی اپ",
  app_support: "صفحه حمایت اپ",
};

export const SUPPORT_STATUS_LABELS: Record<string, string> = {
  open: "باز",
  answered: "پاسخ داده شده",
  closed: "بسته",
};
