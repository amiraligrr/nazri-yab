"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Eye, RefreshCw, X } from "lucide-react";
import { adminApi, useAdminPage } from "@/lib/admin";
import { faNum, formatJalali } from "@/lib/utils";
import { AdminPage, EmptyTable, FilterBar, Panel, Pagination as Pager, Pill, SmallSelect, TableWrap, Td, Th, Tr } from "@/components/admin/admin-ui";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";

interface ClosureRow {
  id: number;
  public_id: string;
  reason: string | null;
  status: string;
  created_at: string;
  reviewed_at: string | null;
  report_public_id: string;
  report_title: string;
  report_status: string;
  first_name: string;
  last_name: string;
  phone: string;
}

export default function AdminClosureRequestsPage() {
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const { page: result, loading, error, reload } = useAdminPage<ClosureRow>(
    `/admin/reports/closure-requests?status=${status}&page=${page}`,
  );
  const rows = result?.items ?? [];
  const meta = result?.meta?.pagination;

  const [modal, setModal] = useState<{ id: number; action: "approve" | "reject"; title: string } | null>(null);
  const [note, setNote] = useState("");
  const [working, setWorking] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit() {
    if (!modal) return;
    if (modal.action === "reject" && note.trim().length < 3) {
      setModalError("دلیل رد الزامی است.");
      return;
    }
    setWorking(true);
    setModalError(null);
    try {
      await adminApi(`/admin/reports/closure-requests/${modal.id}/${modal.action}`, {
        method: "POST",
        body: { note: note.trim() || undefined },
      });
      setSuccess(modal.action === "approve" ? "پایان فعالیت تأیید شد و محل از نقشه فعال حذف شد." : "درخواست رد شد.");
      setModal(null);
      setNote("");
      reload();
    } catch (exception) {
      setModalError(exception instanceof Error ? exception.message : "اقدام انجام نشد.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <AdminPage
      title="درخواست‌های پایان فعالیت"
      description="هیچ محلی با گزارش ساده حذف نمی‌شود؛ تصمیم نهایی با مدیر است و در Audit Log ثبت می‌شود."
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
        <FilterBar>
          <SmallSelect
            label="وضعیت درخواست"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="pending">در انتظار</option>
            <option value="approved">تأییدشده</option>
            <option value="rejected">ردشده</option>
          </SmallSelect>
          <span className="mr-auto text-[10px] text-muted">{meta ? `${faNum(meta.total)} درخواست` : ""}</span>
        </FilterBar>
      </Panel>

      <Panel bodyClassName="p-3">
        <TableWrap>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <Th>گزارش</Th>
                <Th>درخواست‌دهنده</Th>
                <Th>دلیل</Th>
                <Th>وضعیت</Th>
                <Th>زمان</Th>
                <Th>تصمیم</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[11px] text-muted">در حال دریافت…</td>
                </tr>
              ) : rows.length === 0 ? (
                <EmptyTable message="درخواستی با این وضعیت نیست." colSpan={6} />
              ) : (
                rows.map((row) => (
                  <Tr key={row.id}>
                    <Td>
                      <Link href={`/admin/reports?q=${row.report_public_id}`} className="font-bold hover:text-brand">
                        {row.report_title}
                      </Link>
                      <p className="mt-0.5 font-mono text-[8px] text-muted">{row.report_public_id}</p>
                    </Td>
                    <Td className="text-[10px]">
                      <p>{row.first_name} {row.last_name}</p>
                      <p className="mt-0.5 font-mono text-[8px] text-muted" dir="ltr">{row.phone}</p>
                    </Td>
                    <Td className="max-w-[220px] text-[10px] leading-5 text-muted">{row.reason || "بدون توضیح"}</Td>
                    <Td><Pill value={row.status} /></Td>
                    <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(row.created_at, true)}</Td>
                    <Td>
                      {row.status === "pending" ? (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => { setModal({ id: row.id, action: "approve", title: row.report_title }); setNote(""); setModalError(null); }}
                            className="rounded-lg bg-emerald-600 px-2 py-1 text-[9px] font-bold text-white"
                          >
                            <Check className="inline h-3 w-3" /> تأیید
                          </button>
                          <button
                            type="button"
                            onClick={() => { setModal({ id: row.id, action: "reject", title: row.report_title }); setNote(""); setModalError(null); }}
                            className="rounded-lg border border-line px-2 py-1 text-[9px] font-bold text-rose-600"
                          >
                            <X className="inline h-3 w-3" /> رد
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] text-muted">
                          <Eye className="h-3 w-3" />
                          بررسی‌شده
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

      <Modal
        open={modal !== null}
        onClose={() => setModal(null)}
        title={modal?.action === "approve" ? "تأیید پایان فعالیت" : "رد درخواست پایان فعالیت"}
        description={modal ? `گزارش: ${modal.title}` : ""}
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(null)}>انصراف</Button>
            <Button onClick={submit} loading={working} variant={modal?.action === "reject" ? "danger" : "primary"}>
              ثبت تصمیم
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {modal?.action === "approve" ? (
            <Alert variant="warning">
              با تأیید، گزارش از نقشه فعال حذف می‌شود (وضعیت پایان‌یافته) اما اطلاعات آن در تاریخچه باقی می‌ماند.
            </Alert>
          ) : null}
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value.slice(0, 500))}
            placeholder={modal?.action === "approve" ? "یادداشت اختیاری" : "دلیل رد (الزامی)"}
            rows={3}
          />
          {modalError ? <Alert variant="error">{modalError}</Alert> : null}
        </div>
      </Modal>
    </AdminPage>
  );
}
