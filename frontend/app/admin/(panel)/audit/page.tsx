"use client";

import { useState } from "react";
import { Download, Eye, RefreshCw } from "lucide-react";
import { downloadAdminFile, useAdminPage } from "@/lib/admin";
import { faNum, formatJalali } from "@/lib/utils";
import { AdminPage, EmptyTable, FilterBar, Panel, Pagination as Pager, SmallInput, TableWrap, Td, Th, Tr } from "@/components/admin/admin-ui";
import { Modal } from "@/components/ui/modal";
import { Alert } from "@/components/ui/alert";

interface AuditRow {
  id: number;
  admin_id: number | null;
  admin_username: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before_json: string | null;
  after_json: string | null;
  created_at: string;
}

export default function AdminAuditPage() {
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditRow | null>(null);
  const [exporting, setExporting] = useState(false);

  const query = new URLSearchParams();
  if (action.trim()) query.set("action", action.trim());
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  query.set("page", String(page));

  const { page: result, loading, error, reload } = useAdminPage<AuditRow>(`/admin/audit-logs?${query.toString()}`);
  const rows = result?.items ?? [];
  const meta = result?.meta?.pagination;

  async function exportCsv() {
    setExporting(true);
    try {
      await downloadAdminFile(`/admin/audit-logs/export.csv?${query.toString()}`, `nazriyab-audit-${Date.now()}.csv`);
    } finally {
      setExporting(false);
    }
  }

  function pretty(json: string | null) {
    if (!json) return "—";
    try {
      return JSON.stringify(JSON.parse(json), null, 2);
    } catch {
      return json;
    }
  }

  return (
    <AdminPage
      title="Audit Log"
      description="ثبت غیرقابل تغییر اقدامات حساس مدیران. اطلاعات محرمانه مثل رمز و توکن در لاگ ذخیره نمی‌شود."
      actions={
        <>
          <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted">
            <RefreshCw className="h-3.5 w-3.5" />
            به‌روزرسانی
          </button>
          <button type="button" onClick={exportCsv} disabled={exporting} className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50 dark:text-[#06120f]">
            <Download className="h-3.5 w-3.5" />
            خروجی CSV
          </button>
        </>
      }
    >
      {error ? <Alert variant="error">{error}</Alert> : null}

      <Panel bodyClassName="p-3">
        <FilterBar>
          <SmallInput label="اقدام" placeholder="report.approved" value={action} onChange={(event) => { setAction(event.target.value); setPage(1); }} className="w-52" />
          <SmallInput label="از تاریخ" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} />
          <SmallInput label="تا تاریخ" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} />
          <span className="mr-auto text-[10px] text-muted">{meta ? `${faNum(meta.total)} رکورد` : ""}</span>
        </FilterBar>
      </Panel>

      <Panel bodyClassName="p-3">
        <TableWrap>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <Th>زمان</Th>
                <Th>مدیر</Th>
                <Th>اقدام</Th>
                <Th>موجودیت</Th>
                <Th>شناسه</Th>
                <Th> </Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-[11px] text-muted">در حال دریافت…</td></tr>
              ) : rows.length === 0 ? (
                <EmptyTable message="رکوردی پیدا نشد." colSpan={6} />
              ) : (
                rows.map((row) => (
                  <Tr key={row.id}>
                    <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(row.created_at, true)}</Td>
                    <Td className="text-[10px]">{row.admin_username ?? "سیستم"}</Td>
                    <Td className="font-mono text-[10px] font-medium">{row.action}</Td>
                    <Td className="text-[10px] text-muted">{row.entity_type}</Td>
                    <Td className="font-mono text-[9px] text-muted">{row.entity_id ?? "—"}</Td>
                    <Td>
                      <button type="button" onClick={() => setSelected(row)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted hover:text-brand">
                        <Eye className="h-3 w-3" />
                        جزئیات
                      </button>
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </table>
        </TableWrap>
        <Pager meta={meta} onChange={setPage} />
      </Panel>

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title="جزئیات رکورد Audit"
        description={selected ? `${selected.action} · ${formatJalali(selected.created_at, true)}` : ""}
        size="lg"
      >
        {selected ? (
          <div className="grid gap-3">
            <div className="rounded-xl bg-surface-2/40 p-3 text-[10px]">
              <p><span className="text-muted">مدیر: </span>{selected.admin_username ?? "سیستم"}</p>
              <p className="mt-1"><span className="text-muted">موجودیت: </span>{selected.entity_type} #{selected.entity_id}</p>
            </div>
            <div>
              <p className="mb-1 text-[9px] font-bold text-muted">قبل</p>
              <pre className="max-h-40 overflow-auto rounded-xl bg-surface-2/50 p-3 text-[9px] leading-5" dir="ltr">{pretty(selected.before_json)}</pre>
            </div>
            <div>
              <p className="mb-1 text-[9px] font-bold text-muted">بعد</p>
              <pre className="max-h-40 overflow-auto rounded-xl bg-surface-2/50 p-3 text-[9px] leading-5" dir="ltr">{pretty(selected.after_json)}</pre>
            </div>
          </div>
        ) : null}
      </Modal>
    </AdminPage>
  );
}
