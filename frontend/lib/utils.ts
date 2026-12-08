import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const faFormatter = new Intl.NumberFormat("fa-IR");

export function faNum(value: number | string | null | undefined, fallback = "—") {
  if (value === null || value === undefined || value === "") return fallback;
  const numeric = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(numeric)) return fallback;
  return faFormatter.format(numeric);
}

export function toman(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return `${faNum(value)} تومان`;
}

export function compact(value: number) {
  if (value >= 1_000_000) return `${faNum(Math.round(value / 100_000) / 10)} میلیون`;
  if (value >= 1_000) return `${faNum(Math.round(value / 100) / 10)} هزار`;
  return faNum(value);
}

export function formatJalali(value: string | Date | null | undefined, withTime = false) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value.replace(" ", "T")) : value;
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("fa-IR", {
    calendar: "persian",
    year: "numeric",
    month: "long",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

export function formatTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(date);
}

export function relativeTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return "—";
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("fa", { numeric: "auto" });
  const divisions: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.34524, "week"],
    [12, "month"],
    [Infinity, "year"],
  ];
  let duration = seconds;
  for (const [amount, unit] of divisions) {
    if (Math.abs(duration) < amount) return rtf.format(Math.round(duration), unit);
    duration = duration / amount;
  }
  return rtf.format(Math.round(duration), "year");
}

export function initials(firstName?: string | null, lastName?: string | null) {
  const a = firstName?.trim()?.[0] ?? "";
  const b = lastName?.trim()?.[0] ?? "";
  return `${a}${b}` || "؟";
}

export function isTokenExpiredMessage(message: string) {
  return /نشست|وارد|session/i.test(message);
}
