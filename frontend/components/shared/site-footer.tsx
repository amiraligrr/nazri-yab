import Link from "next/link";
import { ArrowUpLeft, Instagram, Mail, MapPin, Send } from "lucide-react";
import { Logo } from "./logo";
import { CreatorSignature } from "./creator-signature";

const columns = [
  {
    title: "نذری‌یاب",
    links: [
      { label: "نذری‌های نزدیک", href: "/app" },
      { label: "نقشه زنده", href: "/app/map" },
      { label: "ثبت نذری", href: "/app/reports/new" },
      { label: "دریافت اپلیکیشن", href: "/#download" },
    ],
  },
  {
    title: "حمایت و حساب",
    links: [
      { label: "حمایت مالی", href: "/app/support" },
      { label: "حساب من", href: "/app/me" },
      { label: "گزارش‌های من", href: "/app/reports" },
      { label: "پشتیبانی", href: "/app/support#contact" },
    ],
  },
  {
    title: "قوانین",
    links: [
      { label: "قوانین و شرایط", href: "/terms" },
      { label: "حریم خصوصی", href: "/privacy" },
      { label: "پنل مدیریت", href: "/admin/login" },
      { label: "وضعیت سرویس", href: "/api/v1/health" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-line/80 bg-surface/40">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-7 text-muted">
              نذری‌یاب با کمک مردم، محل‌های توزیع نذری و موکب‌های اطراف شما را روی نقشه نشان می‌دهد؛ شفاف، بررسی‌شده و
              به‌روز.
            </p>
            <div className="mt-5 flex items-center gap-2">
              <a
                href="mailto:founder@yourlifeos.ir"
                className="grid h-9 w-9 place-items-center rounded-xl border border-line text-muted transition hover:border-brand/30 hover:text-brand"
                aria-label="ایمیل"
              >
                <Mail className="h-4 w-4" />
              </a>
              <a
                href="https://github.com/amiraligrr"
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-9 w-9 place-items-center rounded-xl border border-line text-muted transition hover:border-brand/30 hover:text-brand"
                aria-label="گیت‌هاب"
              >
                <Send className="h-4 w-4" />
              </a>
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-line text-muted">
                <Instagram className="h-4 w-4" />
              </span>
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-bold text-ink">{column.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center gap-1 text-[13px] text-muted transition hover:text-brand"
                    >
                      {link.label}
                      <ArrowUpLeft className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-line/70 bg-surface/60 px-4 py-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-brand" />
            فقط گزارش‌های تأییدشده روی نقشه عمومی نمایش داده می‌شوند.
          </span>
          <span>تأیید پیامکی فعال نیست؛ شماره موبایل برای ارتباطات احتمالی ذخیره می‌شود.</span>
        </div>

        <CreatorSignature className="mt-10" />
      </div>
    </footer>
  );
}
