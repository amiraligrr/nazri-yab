import type { Metadata } from "next";
import { LegalContent } from "@/components/shared/legal-content";

export const metadata: Metadata = {
  title: "سیاست حریم خصوصی",
  description: "نحوه جمع‌آوری، استفاده و نگهداری اطلاعات در نذری‌یاب؛ موقعیت مکانی، تصاویر و پرداخت.",
};

export default function PrivacyPage() {
  return <LegalContent type="privacy" />;
}
