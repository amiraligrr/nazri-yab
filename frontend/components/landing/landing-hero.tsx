"use client";

import Link from "next/link";
import { ArrowLeft, Compass, LocateFixed, MapPinned, ShieldCheck, Sparkles } from "lucide-react";
import { useApi } from "@/lib/hooks";
import type { PublicStats, ReportSummary } from "@/lib/types";
import { faNum, formatTime } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button";
import { NazriMap } from "@/components/map/nazri-map";
import { Skeleton } from "@/components/ui/skeleton";

const DEFAULT = { lat: 35.6892, lng: 51.389, zoom: 11 };

export function LandingHero() {
  const { data: stats } = useApi<PublicStats>("/stats", { auth: "none" });
  const { data: reports, loading } = useApi<ReportSummary[]>(
    `/map/reports?lat=${DEFAULT.lat}&lng=${DEFAULT.lng}&radius_km=30&per_page=12`,
    { auth: "none" },
  );

  const points = (reports ?? []).slice(0, 10).map((report) => ({
    id: report.public_id,
    lat: report.latitude,
    lng: report.longitude,
    title: report.title,
    subtitle: [report.menu, report.city].filter(Boolean).join(" · "),
    href: `/app/report?id=${report.public_id}`,
    kind: report.report_type,
  }));

  const nearest = reports?.[0] ?? null;

  return (
    <section className="relative overflow-hidden bg-hero-glow pt-10 sm:pt-14">
      <div className="pointer-events-none absolute inset-0 bg-grain opacity-70" />
      <div className="pattern-grid pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-40" />

      <div className="container-page relative">
        <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_1.1fr] lg:gap-14">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-surface/80 px-3.5 py-1.5 text-[11px] font-semibold text-brand-strong shadow-sm backdrop-blur dark:text-brand">
              <Sparkles className="h-3.5 w-3.5" />
              سامانه مردمی پیدا کردن نذری
            </span>

            <h1 className="mt-5 text-balance text-[clamp(2rem,5.2vw,3.55rem)] font-extrabold leading-[1.35] tracking-tight">
              نذری نزدیک تو،
              <br />
              <span className="relative inline-block text-brand">
                با کمک مردم
                <svg
                  viewBox="0 0 220 12"
                  className="absolute -bottom-1 right-0 h-2.5 w-full text-accent/70"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path d="M2 8c52-6 118-7 216-2" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-balance text-sm leading-8 text-muted sm:text-[15px]">
              محل‌های توزیع نذری، موکب‌ها و ایستگاه‌های صلواتی را روی نقشه ببین، محل جدید را گزارش کن و به دیگران کمک کن
              نزدیک‌ترین سفره را پیدا کنند. همه گزارش‌ها پیش از انتشار بررسی می‌شوند.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <ButtonLink href="/app" size="lg">
                <MapPinned className="h-4 w-4" />
                مشاهده نذری‌ها
              </ButtonLink>
              <ButtonLink href="/app/reports/new" size="lg" variant="outline">
                <LocateFixed className="h-4 w-4" />
                ثبت نذری
              </ButtonLink>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-brand" />
                فقط گزارش‌های تأییدشده روی نقشه
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-brand" />
                جستجو بدون نیاز به GPS
              </span>
              <span>بدون رمز عبور و پیامک</span>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { value: stats ? faNum(stats.active_reports) : "—", label: "نذری فعال" },
                { value: stats ? faNum(stats.cities_count) : "—", label: "شهر" },
                { value: stats ? faNum(stats.users_count) : "—", label: "همراه" },
                { value: stats ? faNum(stats.supporters_count) : "—", label: "حامی" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-line/70 bg-surface/60 px-3 py-2.5 backdrop-blur">
                  <p className="text-lg font-extrabold leading-tight text-ink">{item.value}</p>
                  <p className="mt-0.5 text-[10px] text-muted">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative animate-rise [animation-delay:120ms]">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-accent/20 blur-3xl" />
            <div className="absolute -bottom-10 -left-6 h-44 w-44 rounded-full bg-brand/20 blur-3xl" />

            <div className="relative overflow-hidden rounded-[2.25rem] border border-line/80 bg-surface shadow-lift">
              <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/25 to-transparent px-4 pb-8 pt-4 text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-semibold backdrop-blur">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-emerald-400" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </span>
                  نقشه زنده نذری‌ها
                </span>
                <span className="rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-medium backdrop-blur">
                  {reports ? `${faNum(reports.length)} نذری نزدیک` : "در حال بارگذاری"}
                </span>
              </div>

              <div className="h-[330px] sm:h-[400px] lg:h-[440px]">
                <NazriMap points={points} lat={DEFAULT.lat} lng={DEFAULT.lng} zoom={11} interactive={false} />
              </div>

              {!loading && points.length === 0 ? (
                <div className="absolute inset-0 z-10 grid place-items-center bg-surface/55 p-6 backdrop-blur-[2px]">
                  <div className="max-w-[250px] rounded-2xl border border-line bg-surface/95 p-4 text-center shadow-soft">
                    <p className="text-sm font-bold">هنوز نذری تأییدشده‌ای اینجا ثبت نشده</p>
                    <Link href="/app/reports/new" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                      اولین گزارش را ثبت کن
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ) : null}

              <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10">
                <div className="pointer-events-auto ml-auto max-w-[280px] rounded-2xl border border-white/40 bg-surface/90 p-3.5 shadow-soft backdrop-blur-xl">
                  {loading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-3.5 w-2/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  ) : nearest ? (
                    <Link href={`/app/report?id=${nearest.public_id}`} className="block">
                      <div className="flex items-center gap-2">
                        <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand/10 text-sm">🍲</span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">{nearest.title}</p>
                          <p className="mt-0.5 truncate text-[10px] text-muted">
                            {nearest.distance_km !== null ? `${faNum(nearest.distance_km)} کیلومتر · ` : ""}
                            {nearest.city ?? "نزدیک شما"}
                          </p>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between rounded-xl bg-brand/5 px-2.5 py-1.5 text-[10px] font-medium text-brand-strong dark:text-brand">
                        <span>فعال تا {formatTime(nearest.ends_at)}</span>
                        <span>جزئیات ←</span>
                      </div>
                    </Link>
                  ) : (
                    <p className="text-center text-[11px] text-muted">نقشه با ثبت اولین گزارش زنده می‌شود.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="absolute -right-3 top-1/3 hidden rounded-2xl border border-line/70 bg-surface/85 px-3 py-2 text-[10px] font-medium text-muted shadow-soft backdrop-blur-md sm:block">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                تأییدشده توسط تیم
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
