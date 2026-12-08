import { jalaaliMonthLength, toGregorian, toJalaali } from "jalaali-js";

export const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

export interface JalaliParts {
  jy: number;
  jm: number;
  jd: number;
}

export function isoToJalali(iso: string): JalaliParts | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [gy, gm, gd] = iso.split("-").map(Number);
  return toJalaali(gy, gm, gd);
}

export function jalaliToIso(jy: number, jm: number, jd: number): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${String(gy).padStart(4, "0")}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function todayJalali(): JalaliParts {
  return toJalaali(...(todayIso().split("-").map(Number) as [number, number, number]));
}

export function daysInJalaliMonth(jy: number, jm: number): number {
  return jalaaliMonthLength(jy, jm);
}

export function clampJalaliDay(jy: number, jm: number, jd: number): number {
  return Math.min(jd, daysInJalaliMonth(jy, jm));
}

export function jalaliLabel(iso: string): string {
  const parts = isoToJalali(iso);
  if (!parts) return "—";
  return `${parts.jd} ${JALALI_MONTHS[parts.jm - 1]} ${parts.jy}`;
}
