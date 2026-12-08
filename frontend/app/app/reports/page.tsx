"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ClipboardList, Clock3, FileWarning, Plus } from "lucide-react";
import { buildQuery, getUserToken } from "@/lib/api";
import { useApi, usePagedApi } from "@/lib/hooks";
import type { ReportDetail, ReportStatus, User } from "@/lib/types";
import { REPORT_TYPE_LABELS, STATUS_LABELS, STATUS_TONE } from "@/lib/labels";
import { cn, faNum, formatJalali } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Alert } from "@/components/ui/alert";

const filters: { value: string; label: string }[] = [
  { value: "", label: "همه" },
  { value: "pending", label: "در انتظار" },
  { value: "approved", label: "تأییدشده" },
  { value: "needs_revision", label: "نیاز به اصلاح" },
  { value: "rejected", label: "ردشده" },
  { value: "expired", label: "پایان‌یافته" },
];

export default function MyReportsPage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const token = Boolean(getUserToken());
    setLoggedIn(token);
    setChecked(true);
    if (!token) router.replace("/app/onboarding");
  }, [router]);

  const { data: me } = useApi<{ user: User; summary: { reports: Record<string, number> } }>(loggedIn ? "/users/me" : null);
  const { page: result, loading, error, reload } = usePagedApi<ReportDetail>(
    loggedIn ? `/users/me/reports${buildQuery({ status, page, per_page: 10 })}` : null,
  );

  const counts = useMemo(() => me?.summary.reports ?? {}, [me]);
  const items = result?.items ?? [];
  const pagination = result?.meta?.pagination;

  if (!checked) return null;

  return (
    <div className="container-page pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">گزارش‌های من</h1>
          <p className="mt-1 text-[12px] text-muted">وضعیت بررسی همه نذری‌هایی که ثبت کرده‌ای.</p>
        </div>
        <ButtonLink href="/app/reports/new" size="sm">
          <Plus className="h-4 w-4" />
          ثبت نذری جدید
        </ButtonLink>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["در انتظار", counts.pending ?? 0, "text-amber-600"],
          ["تأییدشده", counts.approved ?? 0, "text-emerald-600"],
          ["نیاز به اصلاح", counts.needs_revision ?? 0, "text-sky-600"],
          ["ردشده", counts.rejected ?? 0, "text-rose-600"],
        ].map(([label, value, tone]) => (
          <div key={String(label)} className="rounded-2xl border border-line/70 bg-surface p-3.5">
            <p className={cn("text-lg font-extrabold", tone as string)}>{faNum(Number(value))}</p>
            <p className="mt-0.5 text-[10px] text-muted">{label}</p>
          </div>
        ))}
      </div>

      <div className="no-scrollbar mt-5 flex gap-1.5 overflow-x-auto pb-1">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => {
              setStatus(filter.value);
              setPage(1);
            }}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition ${
              status === filter.value
                ? "border-brand bg-brand text-white dark:text-[#06120f]"
                : "border-line bg-surface text-muted"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading ? (
          [0, 1, 2].map((key) => <div key={key} className="h-28 animate-pulse rounded-2xl bg-surface-2" />)
        ) : items.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="گزارشی در این وضعیت نیست"
            description="با ثبت نذری، اولین گزارش خودت را بساز. بعد از بررسی، وضعیت اینجا به‌روز می‌شود."
            actionLabel="ثبت نذری"
            actionHref="/app/reports/new"
          />
        ) : (
          items.map((report) => (
            <Link
              key={report.public_id}
              href={`/app/report?id=${report.public_id}&mine=1`}
              className="card block p-4 transition hover:border-brand/25 hover:shadow-lift"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="line-clamp-1 text-[14px] font-bold">{report.title}</h2>
                    <Badge className={STATUS_TONE[report.status as ReportStatus]}>{STATUS_LABELS[report.status as ReportStatus]}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-1 text-[11px] text-muted">
                    {report.menu} · {REPORT_TYPE_LABELS[report.report_type]} · {report.city.name}
                  </p>
                  <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted">
                    <Clock3 className="h-3 w-3" />
                    ثبت {formatJalali(report.created_at, true)}
                  </p>
                  {report.rejection_reason && ["rejected", "needs_revision"].includes(report.status) ? (
                    <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-surface-2/60 px-2.5 py-2 text-[10px] leading-5 text-muted">
                      <FileWarning className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      {report.rejection_reason}
                    </p>
                  ) : null}
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-line/70 px-3 py-2 text-[10px] font-bold text-brand">
                  جزئیات
                  <ArrowLeft className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))
        )}
      </div>

      {pagination && pagination.total_pages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="rounded-xl border border-line px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            قبلی
          </button>
          <span className="rounded-xl bg-surface-2 px-4 py-2 text-xs font-bold">
            {faNum(page)} از {faNum(pagination.total_pages)}
          </span>
          <button
            type="button"
            disabled={page >= pagination.total_pages}
            onClick={() => setPage((value) => value + 1)}
            className="rounded-xl border border-line px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            بعدی
          </button>
        </div>
      ) : null}

      {!loggedIn ? (
        <div className="mt-6">
          <Alert variant="warning">
            برای دیدن گزارش‌هایت ابتدا پروفایل بساز.
            <Link href="/app/onboarding" className="mr-1 font-bold text-brand">
              ساخت پروفایل
            </Link>
          </Alert>
        </div>
      ) : null}
    </div>
  );
}
