"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, Navigation } from "lucide-react";
import { useApi } from "@/lib/hooks";
import type { ReportSummary } from "@/lib/types";
import { faNum, formatTime } from "@/lib/utils";
import { FOOD_LABELS } from "@/lib/labels";
import { NazriMap } from "@/components/map/nazri-map";
import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";

const CENTER = { lat: 35.6892, lng: 51.389, zoom: 11 };

export function LandingMap() {
  const { data, loading } = useApi<ReportSummary[]>(
    `/map/reports?lat=${CENTER.lat}&lng=${CENTER.lng}&radius_km=40&per_page=60`,
    { auth: "none" },
  );
  const [selected, setSelected] = useState<string | null>(null);

  const points = useMemo(
    () =>
      (data ?? []).map((report) => ({
        id: report.public_id,
        lat: report.latitude,
        lng: report.longitude,
        title: report.title,
        subtitle: `${report.menu} · ${report.city ?? ""}`,
        href: `/app/report?id=${report.public_id}`,
        kind: report.report_type,
      })),
    [data],
  );

  const nearest = useMemo(
    () => [...(data ?? [])].sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999)).slice(0, 5),
    [data],
  );

  return (
    <section className="container-page py-16 sm:py-20">
      <SectionHeading
        eyebrow="نقشه تعاملی"
        title="همه‌چیز روی نقشه، بدون سردرگمی"
        description="موقعیت تقریبی، نوع پذیرایی و ساعت فعالیت را یک‌جا ببین. با جستجوی شهر یا انتخاب نقطه، نذری‌های اطراف را پیدا کن."
      />

      <div className="card mt-10 overflow-hidden">
        <div className="grid lg:grid-cols-[1fr_360px]">
          <div className="relative order-2 h-[380px] lg:order-1 lg:h-[520px]">
            <NazriMap
              points={points}
              lat={CENTER.lat}
              lng={CENTER.lng}
              zoom={CENTER.zoom}
              selectedId={selected}
              onSelect={(point) => setSelected(point.id)}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
              <span className="pointer-events-auto rounded-full border border-line/60 bg-surface/85 px-3 py-1.5 text-[10px] font-semibold text-ink shadow-sm backdrop-blur">
                {loading ? "در حال دریافت…" : `${faNum(points.length)} نذری در محدوده تهران`}
              </span>
              <Link
                href="/app/map"
                className="pointer-events-auto rounded-full bg-brand px-3 py-1.5 text-[10px] font-semibold text-white shadow-sm dark:text-[#06120f]"
              >
                نقشه کامل
              </Link>
            </div>
          </div>

          <aside className="order-1 border-b border-line/70 bg-surface/60 p-4 lg:order-2 lg:border-b-0 lg:border-l">
            <div className="flex items-center justify-between px-1 pb-3">
              <h3 className="text-sm font-bold">نزدیک‌ترین نذری‌ها</h3>
              <Badge className="bg-brand/10 text-brand-strong dark:text-brand">تهران و اطراف</Badge>
            </div>

            <div className="space-y-2.5">
              {loading
                ? [0, 1, 2, 3].map((key) => (
                    <div key={key} className="h-[76px] animate-pulse rounded-2xl bg-surface-2" />
                  ))
                : nearest.length > 0
                  ? nearest.map((report) => (
                      <button
                        key={report.public_id}
                        type="button"
                        onClick={() => setSelected(report.public_id)}
                        className={`w-full rounded-2xl border p-3 text-right transition ${
                          selected === report.public_id
                            ? "border-brand/40 bg-brand/5"
                            : "border-line/70 bg-surface hover:border-brand/25 hover:bg-brand/[0.03]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-bold">{report.title}</p>
                            <p className="mt-0.5 truncate text-[11px] text-muted">
                              {report.menu} · {FOOD_LABELS[report.food_category]}
                            </p>
                          </div>
                          {report.distance_km !== null ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2 py-1 text-[10px] font-semibold text-muted">
                              <Navigation className="h-3 w-3" />
                              {faNum(report.distance_km)} کیلومتر
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-brand" />
                            {report.city ?? "—"}
                          </span>
                          <span>فعال تا {formatTime(report.ends_at)}</span>
                        </div>
                      </button>
                    ))
                  : (
                      <div className="rounded-2xl border border-dashed border-line p-6 text-center">
                        <p className="text-xs font-medium text-muted">در این محدوده نذری تأییدشده‌ای نیست.</p>
                        <Link href="/app/reports/new" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand">
                          ثبت نذری جدید
                          <ArrowLeft className="h-3 w-3" />
                        </Link>
                      </div>
                    )}
            </div>

            <Link
              href="/app"
              className="mt-4 flex items-center justify-center gap-1.5 rounded-2xl border border-line/70 bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-brand/30 hover:text-brand"
            >
              مشاهده فهرست کامل
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
