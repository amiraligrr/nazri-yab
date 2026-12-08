import { ClipboardCheck, MapPinned, Search, Send } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";

const steps = [
  {
    icon: Search,
    title: "نزدیک خودت را ببین",
    description: "شهر یا موقعیتت را انتخاب کن؛ نذری‌های فعال اطراف را با فاصله و نوع غذا روی نقشه ببین.",
    badge: "۱",
  },
  {
    icon: MapPinned,
    title: "جزئیات را بررسی کن",
    description: "ساعت فعالیت، آدرس و نوع پذیرایی هر محل را ببین و مسیرت را انتخاب کن.",
    badge: "۲",
  },
  {
    icon: Send,
    title: "محل جدید را گزارش کن",
    description: "اگر نذری‌ای می‌شناسی که روی نقشه نیست، در چند ثانیه ثبتش کن تا تیم بررسی کند.",
    badge: "۳",
  },
  {
    icon: ClipboardCheck,
    title: "بررسی و انتشار",
    description: "هر گزارش قبل از نمایش عمومی توسط تیم بررسی می‌شود؛ پایان فعالیت هم گزارش می‌شود.",
    badge: "۴",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="container-page py-20 sm:py-24">
      <SectionHeading
        eyebrow="چطور کار می‌کند"
        title="از نقشه تا سفره، در چهار قدم ساده"
        description="نذری‌یاب یک فهرست ثابت نیست؛ با گزارش مردم زنده می‌ماند. هر گزارش بررسی می‌شود و هر پایان فعالیت، به‌روزرسانی."
      />

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <article
            key={step.title}
            className="card group relative overflow-hidden p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <span className="absolute -left-2 -top-3 text-[86px] font-black leading-none text-brand/[0.05]">
              {step.badge}
            </span>
            <div className="relative grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand transition group-hover:bg-brand group-hover:text-white dark:group-hover:text-[#06120f]">
              <step.icon className="h-5 w-5" />
            </div>
            <h3 className="relative mt-5 text-[15px] font-bold">{step.title}</h3>
            <p className="relative mt-2 text-[13px] leading-7 text-muted">{step.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
