"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Eye, Flag, RefreshCw, Search } from "lucide-react";
import { downloadAdminFile, useAdminPage, type AdminReportRow } from "@/lib/admin";
import { useDebounced } from "@/lib/hooks";
import { faNum, formatJalali } from "@/lib/utils";
import { AdminPage, EmptyTable, FilterBar, Panel, Pagination as Pager, Pill, SmallInput, SmallSelect, TableWrap, Td, Th, Tr } from "@/components/admin/admin-ui";

export default function AdminReportsPage() {
  const [status, setStatus] = useState("");
  const [flagged, setFlagged] = useState(false);
  const [q, setQ] = useState("");
  const debouncedQ = useDebounced(q, 400);
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (flagged) query.set("flagged", "1");
  if (debouncedQ.trim()) query.set("q", debouncedQ.trim());
  query.set("page", String(page));
  query.set("per_page", "20");

  const { page: result, loading, error, reload } = useAdminPage<AdminReportRow>(`/admin/reports?${query.toString()}`);
  const data = result?.items ?? [];
  const meta = result?.meta?.pagination;

  async function exportCsv() {
    setExporting(true);
    try {
      await downloadAdminFile(`/admin/reports/export.csv?${query.toString()}`, `nazriyab-reports-${Date.now()}.csv`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminPage
      title="مدیریت گزارش‌ها"
      description="بررسی، تأیید، رد یا ارجاع گزارش‌های مردمی. فقط گزارش‌های تأییدشده روی نقشه عمومی دیده می‌شوند."
      actions={
        <>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            به‌روزرسانی
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50 dark:text-[#06120f]"
          >
            <Download className="h-3.5 w-3.5" />
            خروجی CSV
          </button>
        </>
      }
    >
      <Panel bodyClassName="p-3">
        <FilterBar>
          <SmallInput
            label="جستجو"
            placeholder="عنوان، آدرس یا شناسه"
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setPage(1);
            }}
            className="w-56"
          />
          <SmallSelect
            label="وضعیت"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">همه</option>
            <option value="pending">در انتظار</option>
            <option value="approved">تأییدشده</option>
            <option value="needs_revision">نیاز به اصلاح</option>
            <option value="rejected">ردشده</option>
            <option value="expired">پایان‌یافته</option>
          </SmallSelect>
          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3 text-[10px] font-medium">
            <input
              type="checkbox"
              checked={flagged}
              onChange={(event) => {
                setFlagged(event.target.checked);
                setPage(1);
              }}
              className="h-3.5 w-3.5 accent-[rgb(var(--brand))]"
            />
            فقط موارد مشکوک
          </label>
          {(status || flagged || q) && (
            <button
              type="button"
              onClick={() => {
                setStatus("");
                setFlagged(false);
                setQ("");
                setPage(1);
              }}
              className="text-[10px] font-semibold text-brand"
            >
              پاک‌کردن فیلترها
            </button>
          )}
          <span className="mr-auto text-[10px] text-muted">{meta ? `${faNum(meta.total)} گزارش` : ""}</span>
        </FilterBar>
      </Panel>

      <Panel bodyClassName="p-3">
        {error ? (
          <p className="rounded-xl bg-red-50 p-3 text-[11px] text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>
        ) : (
          <>
            <TableWrap>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <Th>شناسه</Th>
                    <Th>عنوان</Th>
                    <Th>شهر</Th>
                    <Th>گزارش‌دهنده</Th>
                    <Th>وضعیت</Th>
                    <Th>فیلترینگ</Th>
                    <Th>زمان ثبت</Th>
                    <Th> </Th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-[11px] text-muted">
                        در حال دریافت…
                      </td>
                    </tr>
                  ) : data.length === 0 ? (
                    <EmptyTable message="گزارشی با این فیلترها پیدا نشد." colSpan={8} />
                  ) : (
                    data.map((report) => (
                      <Tr key={report.id}>
                        <Td className="font-mono text-[10px] text-muted">{report.public_id}</Td>
                        <Td>
                          <Link href={`/admin/reports/view?id=${report.id}`} className="font-bold hover:text-brand">
                            {report.title}
                          </Link>
                          <p className="mt-0.5 text-[9px] text-muted">{report.menu}</p>
                        </Td>
                        <Td className="text-[10px]">{report.province}، {report.city}</Td>
                        <Td className="text-[10px]">
                          <p>{report.user.name}</p>
                          <p className="mt-0.5 font-mono text-[9px] text-muted" dir="ltr">{report.user.phone}</p>
                        </Td>
                        <Td><Pill value={report.status} /></Td>
                        <Td>
                          <span className={report.moderation_status === "flagged" ? "text-orange-600" : "text-muted"}>
                            {report.moderation_status === "flagged" ? <Flag className="h-3.5 w-3.5" /> : "پاک"}
                          </span>
                        </Td>
                        <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(report.created_at, true)}</Td>
                        <Td>
                          <Link
                            href={`/admin/reports/view?id=${report.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted hover:text-brand"
                          >
                            <Eye className="h-3 w-3" />
                            بررسی
                          </Link>
                        </Td>
                      </Tr>
                    ))
                  )}
                </tbody>
              </table>
            </TableWrap>
            <Pager meta={meta} onChange={setPage} />
          </>
        )}
      </Panel>
    </AdminPage>
  );
}
