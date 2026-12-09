import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ثبت نذری جدید",
  description: "اطلاعات محل توزیع نذری را ثبت کنید تا پس از بررسی تیم نذری‌یاب روی نقشه عمومی نمایش داده شود.",
  robots: { index: false, follow: false },
};

export default function NewReportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
