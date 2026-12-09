import { ChevronDown } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { faqs as FAQS } from "@/lib/faq-data";

const faqs = FAQS;

export function FAQ() {
  return (
    <section className="container-page pb-24 pt-4">
      <SectionHeading eyebrow="پرسش‌های پرتکرار" title="چیزهایی که خوب است بدانید" />

      <div className="mx-auto mt-10 max-w-3xl space-y-3">
        {faqs.map((item) => (
          <details key={item.q} className="group card overflow-hidden p-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" />
            </summary>
            <div className="border-t border-line/60 px-5 py-4 text-[13px] leading-7 text-muted">{item.a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
