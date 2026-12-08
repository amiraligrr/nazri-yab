import Link from "next/link";
import { Clock3, MapPin, Navigation } from "lucide-react";
import type { ReportSummary } from "@/lib/types";
import { FOOD_EMOJI, FOOD_LABELS, REPORT_TYPE_LABELS, REPORT_TYPE_TONE } from "@/lib/labels";
import { cn, faNum, formatJalali, formatTime } from "@/lib/utils";
import { Badge } from "../ui/badge";

export function ReportCard({ report, href, priority }: { report: ReportSummary; href?: string; priority?: boolean }) {
  const target = href ?? `/app/report?id=${report.public_id}`;

  return (
    <Link
      href={target}
      className="group card block overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift focus-visible:-translate-y-1"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-brand/15 via-surface-2 to-accent/20">
        <div className="absolute inset-0 grid place-items-center text-5xl opacity-40">
          {FOOD_EMOJI[report.food_category] ?? "🍲"}
        </div>
        {report.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={report.image_url}
            alt={report.title}
            loading={priority ? "eager" : "lazy"}
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : null}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent" />

        <div className="absolute right-3 top-3 flex flex-wrap gap-1.5">
          <Badge className={cn("bg-white/90 text-ink shadow-sm backdrop-blur dark:bg-black/50 dark:text-white", REPORT_TYPE_TONE[report.report_type])}>
            {REPORT_TYPE_LABELS[report.report_type]}
          </Badge>
          <Badge className="bg-white/90 text-ink shadow-sm backdrop-blur dark:bg-black/50 dark:text-white">
            {FOOD_LABELS[report.food_category]}
          </Badge>
        </div>

        {report.distance_km !== null ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            <Navigation className="h-3 w-3" />
            {faNum(report.distance_km)} کیلومتر
          </span>
        ) : null}
      </div>

      <div className="p-4 sm:p-5">
        <h3 className="line-clamp-1 text-[15px] font-bold text-ink transition group-hover:text-brand">{report.title}</h3>
        <p className="mt-1.5 line-clamp-1 text-xs text-muted">{report.menu}</p>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
          <span className="line-clamp-1">
            {[report.province, report.city].filter(Boolean).join("، ")} · {report.address}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3.5 w-3.5" />
            {formatJalali(report.starts_at)} · {formatTime(report.starts_at)}
          </span>
          <span className="rounded-full bg-brand/8 px-2 py-1 font-medium text-brand-strong dark:bg-brand/10 dark:text-brand">
            فعال
          </span>
        </div>
      </div>
    </Link>
  );
}
