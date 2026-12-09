import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { LandingHero } from "@/components/landing/landing-hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { FeaturedReports } from "@/components/landing/featured-reports";
import { LandingMap } from "@/components/landing/landing-map";
import { SupportSection } from "@/components/landing/support-section";
import { DownloadSection } from "@/components/landing/download-section";
import { FAQ } from "@/components/landing/faq";
import { AdBanner } from "@/components/landing/ad-banner";
import { faqs } from "@/lib/faq-data";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "نذری‌یاب | پیدا کردن نذری و موکب نزدیک شما روی نقشه",
  description:
    "با نذری‌یاب نذری نزدیک خودت را پیدا کن: نقشه موکب‌ها، ایستگاه‌های صلواتی و محل‌های توزیع غذای نذری در تهران و سراسر ایران. گزارش‌های مردمی و بررسی‌شده.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((item) => ({
              "@type": "Question",
              name: item.q,
              acceptedAnswer: { "@type": "Answer", text: item.a },
            })),
          }),
        }}
      />
      <SiteHeader />
      <main>
        <LandingHero />
        <div className="container-page">
          <div className="mt-12 grid gap-3 rounded-3xl border border-line/70 bg-surface/60 p-3 sm:grid-cols-3 sm:p-4">
            {[
              ["تأیید انسانی گزارش‌ها", "بدون داده ساختگی روی نقشه"],
              ["بازیابی نشست", "بدون رمز و OTP؛ با توکن امن"],
              ["محدوده ایران", "نقشه، استان و شهر"],
            ].map(([title, sub]) => (
              <div key={title} className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                <div>
                  <p className="text-xs font-bold text-ink">{title}</p>
                  <p className="mt-0.5 text-[10px] text-muted">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <HowItWorks />
        <FeaturedReports />
        <LandingMap />
        <SupportSection />
        <DownloadSection />
        <AdBanner />
        <FAQ />
      </main>
      <SiteFooter />
    </>
  );
}
