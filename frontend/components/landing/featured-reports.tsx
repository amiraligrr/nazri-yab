"use client";

import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { useApi } from "@/lib/hooks";
import type { ReportSummary } from "@/lib/types";
import { ReportCard } from "@/components/shared/report-card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/shared/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/states";

export function FeaturedReports() {
  const { data, loading, error, reload } = useApi<ReportSummary[]>("/reports?per_page=6", { auth: "none" });

  return (
    <section className="container-page py-4 sm:py-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          align="start"
          eyebrow="زنده از نقشه"
          title="نذری‌های تازه، نزدیک شما"
          description="گزارش‌هایی که همین حالا فعال‌اند و تأیید تیم را گرفته‌اند."
        />
        <Link
          href="/app"
          className="group inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-4 py-2 text-xs font-semibold text-ink transition hover:border-brand/30 hover:text-brand"
        >
          همه نذری‌ها
          <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-0.5" />
        </Link>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <CardSkeleton key={key} />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((report, index) => (
            <ReportCard key={report.public_id} report={report} priority={index === 0} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={SearchX}
          title="هنوز نذری فعالی ثبت نشده"
          description="اولین نفری باش که یک نذری نزدیک خودش را ثبت می‌کند. گزارش شما بعد از بررسی روی نقشه منتشر می‌شود."
          actionLabel="ثبت اولین نذری"
          actionHref="/app/reports/new"
        />
      )}

      <div className="mt-6 text-center">
        <ButtonLink href="/app/map" variant="ghost" size="sm">
          دیدن نقشه کامل
          <ArrowLeft className="h-3.5 w-3.5" />
        </ButtonLink>
      </div>
    </section>
  );
}
