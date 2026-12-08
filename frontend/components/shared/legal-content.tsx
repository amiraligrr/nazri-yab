"use client";

import Link from "next/link";
import { ArrowRight, FileText, ShieldCheck } from "lucide-react";
import { useApi } from "@/lib/hooks";
import type { LegalDocument } from "@/lib/types";
import { formatJalali } from "@/lib/utils";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { Markdown } from "@/components/shared/markdown";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";

export function LegalContent({ type }: { type: "terms" | "privacy" }) {
  const { data, loading, error, reload } = useApi<LegalDocument>(`/legal/${type}`, { auth: "none" });
  const isTerms = type === "terms";

  return (
    <>
      <SiteHeader />
      <main className="container-page max-w-3xl py-10">
        <div className="flex items-center gap-2 text-[11px] text-muted">
          <Link href="/" className="hover:text-ink">
            خانه
          </Link>
          <ArrowRight className="h-3 w-3 rotate-180" />
          <span className="text-ink">{isTerms ? "قوانین و شرایط" : "حریم خصوصی"}</span>
        </div>

        <div className="mt-5 flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand">
            {isTerms ? <FileText className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
          </span>
          <div>
            <h1 className="text-2xl font-extrabold">{isTerms ? "قوانین و شرایط استفاده" : "سیاست حریم خصوصی"}</h1>
            <p className="mt-1 text-[11px] text-muted">
              {data ? `نسخه ${data.version} · آخرین به‌روزرسانی ${formatJalali(data.updated_at)}` : "در حال دریافت متن رسمی…"}
            </p>
          </div>
        </div>

        <div className="card mt-6 p-5 sm:p-7">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-6 h-6 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          ) : error || !data ? (
            <ErrorState message={error ?? "متن قوانین در دسترس نیست."} onRetry={reload} />
          ) : (
            <Markdown content={data.body_md} />
          )}
        </div>

        <p className="mt-4 text-center text-[10px] leading-5 text-muted">
          نسخه‌های قبلی برای سابقه نگهداری می‌شوند. زمان پذیرش نسخه فعلی هنگام ثبت‌نام در دیتابیس ذخیره شده است.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
