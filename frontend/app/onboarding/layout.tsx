import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "شروع و ثبت‌نام",
  description:
    "به نذری‌یاب خوش آمدی. در چند قدم ساده شهر، پروفایل و شماره موبایل را ثبت کن و نذری‌های نزدیکت را ببین. بدون رمز عبور و بدون پیامک تأیید.",
  alternates: { canonical: "/onboarding/" },
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
