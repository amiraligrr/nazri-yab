import type { Metadata } from "next";
import { LegalContent } from "@/components/shared/legal-content";

export const metadata: Metadata = {
  title: "قوانین و شرایط استفاده",
  description: "قوانین استفاده از نذری‌یاب، مسئولیت گزارش‌ها، محتوای مجاز و شرایط حمایت مالی.",
};

export default function TermsPage() {
  return <LegalContent type="terms" />;
}
