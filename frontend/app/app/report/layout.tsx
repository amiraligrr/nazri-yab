import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "جزئیات نذری",
  description:
    "جزئیات یک نذری تأییدشده: نوع غذا، آدرس، زمان فعالیت و مسیریابی. اطلاعات از سرور نذری‌یاب دریافت می‌شود.",
  alternates: { canonical: "/app/report/" },
};

export default function ReportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
