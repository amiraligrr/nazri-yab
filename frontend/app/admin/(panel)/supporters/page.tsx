"use client";

import { useState } from "react";
import { EyeOff, RefreshCw, Users } from "lucide-react";
import { adminApi, useAdminPage } from "@/lib/admin";
import { faNum, formatJalali, toman } from "@/lib/utils";
import { AdminPage, EmptyTable, Panel, Pagination as Pager, TableWrap, Td, Th, Tr } from "@/components/admin/admin-ui";
import { Alert } from "@/components/ui/alert";

interface SupporterRow {
  id: number;
  display_name: string | null;
  show_public: number;
  show_amount: number;
  total_toman: number;
  donations_count: number;
  created_at: string;
  first_name: string;
  last_name: string;
  phone: string;
}

export default function AdminSupportersPage() {
  const [page, setPage] = useState(1);
  const { page: result, loading, error, reload } = useAdminPage<SupporterRow>(`/admin/supporters?page=${page}`);
  const rows = result?.items ?? [];
  const meta = result?.meta?.pagination;
  const [success, setSuccess] = useState<string | null>(null);

  async function hide(id: number) {
    await adminApi(`/admin/supporters/${id}`, { method: "PATCH" });
    setSuccess("نمایش عمومی این حامی غیرفعال شد. این اقدام فقط دسترسی را کم می‌کند و رضایت کاربر را تغییر نمی‌دهد.");
    reload();
  }

  return (
    <AdminPage
      title="مدیریت حامیان"
      description="نام و مبلغ فقط با رضایت خود کاربر نمایش داده می‌شود. مدیر می‌تواند نمایش را محدودتر کند، نه بیشتر."
      actions={
        <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted">
          <RefreshCw className="h-3.5 w-3.5" />
          به‌روزرسانی
        </button>
      }
    >
      {success ? <Alert variant="success">{success}</Alert> : null}
      {error ? <Alert variant="error">{error}</Alert> : null}

      <Panel bodyClassName="p-3">
        <TableWrap>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <Th>حامی</Th>
                <Th>کاربر</Th>
                <Th>مجموع حمایت</Th>
                <Th>تعداد</Th>
                <Th>نمایش نام</Th>
                <Th>نمایش مبلغ</Th>
                <Th>تاریخ</Th>
                <Th> </Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="py-10 text-center text-[11px] text-muted">در حال دریافت…</td></tr>
              ) : rows.length === 0 ? (
                <EmptyTable message="حامی‌ای ثبت نشده." colSpan={8} />
              ) : (
                rows.map((row) => (
                  <Tr key={row.id}>
                    <Td className="font-bold">{row.display_name || "ناشناس"}</Td>
                    <Td className="text-[10px]">
                      <p>{row.first_name} {row.last_name}</p>
                      <p className="mt-0.5 font-mono text-[8px] text-muted" dir="ltr">{row.phone}</p>
                    </Td>
                    <Td>{toman(row.total_toman)}</Td>
                    <Td>{faNum(row.donations_count)}</Td>
                    <Td>{row.show_public ? <span className="text-emerald-600">بله</span> : <span className="text-muted">خیر</span>}</Td>
                    <Td>{row.show_amount ? <span className="text-emerald-600">بله</span> : <span className="text-muted">خیر</span>}</Td>
                    <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(row.created_at)}</Td>
                    <Td>
                      {row.show_public ? (
                        <button
                          type="button"
                          onClick={() => hide(row.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-rose-600"
                        >
                          <EyeOff className="h-3 w-3" />
                          پنهان‌کردن
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] text-muted">
                          <Users className="h-3 w-3" />
                          خصوصی
                        </span>
                      )}
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </table>
        </TableWrap>
        <Pager meta={meta} onChange={setPage} />
      </Panel>
    </AdminPage>
  );
}
