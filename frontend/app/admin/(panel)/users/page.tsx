"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Eye, RefreshCw, Search } from "lucide-react";
import { downloadAdminFile, useAdminPage, type AdminUserRow } from "@/lib/admin";
import { useDebounced } from "@/lib/hooks";
import { faNum, formatJalali } from "@/lib/utils";
import { AdminPage, EmptyTable, FilterBar, Panel, Pagination as Pager, Pill, SmallInput, SmallSelect, TableWrap, Td, Th, Tr } from "@/components/admin/admin-ui";

export default function AdminUsersPage() {
  const [q, setQ] = useState("");
  const debouncedQ = useDebounced(q, 400);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const query = new URLSearchParams();
  if (debouncedQ.trim()) query.set("q", debouncedQ.trim());
  if (status) query.set("status", status);
  query.set("page", String(page));
  query.set("per_page", "20");

  const { page: result, loading, error, reload } = useAdminPage<AdminUserRow>(`/admin/users?${query.toString()}`);
  const users = result?.items ?? [];
  const meta = result?.meta?.pagination;

  async function exportCsv() {
    setExporting(true);
    try {
      await downloadAdminFile(`/admin/users/export.csv?${query.toString()}`, `nazriyab-users-${Date.now()}.csv`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminPage
      title="مدیریت کاربران"
      description="مشاهده پروفایل، وضعیت حساب، تعداد گزارش‌ها و حمایت‌ها. مشاهده شماره موبایل در Audit Log ثبت می‌شود."
      actions={
        <>
          <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted">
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
            placeholder="نام یا شماره موبایل"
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
            <option value="active">فعال</option>
            <option value="blocked">مسدود</option>
          </SmallSelect>
          <span className="mr-auto text-[10px] text-muted">{meta ? `${faNum(meta.total)} کاربر` : ""}</span>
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
                    <Th>کاربر</Th>
                    <Th>موبایل</Th>
                    <Th>استان / شهر</Th>
                    <Th>گزارش‌ها</Th>
                    <Th>حمایت</Th>
                    <Th>وضعیت</Th>
                    <Th>عضویت</Th>
                    <Th> </Th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-[11px] text-muted">در حال دریافت…</td>
                    </tr>
                  ) : users.length === 0 ? (
                    <EmptyTable message="کاربری پیدا نشد." colSpan={8} />
                  ) : (
                    users.map((user) => (
                      <Tr key={user.id}>
                        <Td>
                          <Link href={`/admin/users/view?id=${user.id}`} className="font-bold hover:text-brand">
                            {user.first_name} {user.last_name}
                          </Link>
                          <p className="mt-0.5 text-[9px] text-muted">#{user.id} · {user.age ?? "—"} سال</p>
                        </Td>
                        <Td className="font-mono text-[10px]" dir="ltr">{user.phone}</Td>
                        <Td className="text-[10px]">{user.province}، {user.city}</Td>
                        <Td className="text-[10px]">
                          <span className="font-bold">{faNum(user.reports_count ?? 0)}</span>
                          <span className="text-muted"> / {faNum(user.approved_count ?? 0)} تأیید</span>
                        </Td>
                        <Td className="text-[10px]">{faNum(user.donations_total ?? 0)} ت</Td>
                        <Td><Pill value={user.status} /></Td>
                        <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(user.created_at)}</Td>
                        <Td>
                          <Link
                            href={`/admin/users/view?id=${user.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted hover:text-brand"
                          >
                            <Eye className="h-3 w-3" />
                            مشاهده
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
