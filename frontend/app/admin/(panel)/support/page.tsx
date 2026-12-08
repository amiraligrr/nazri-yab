"use client";

import { useState } from "react";
import { MessageSquare, RefreshCw, Send } from "lucide-react";
import { adminApi, useAdminPage, type AdminSupportRow } from "@/lib/admin";
import { useDebounced } from "@/lib/hooks";
import { faNum, formatJalali } from "@/lib/utils";
import { AdminPage, EmptyTable, FilterBar, Panel, Pagination as Pager, Pill, SmallInput, SmallSelect, TableWrap, Td, Th, Tr } from "@/components/admin/admin-ui";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";

interface SupportDetail {
  message: AdminSupportRow & { reply: string | null; replied_at: string | null; user_id: number | null };
  user: { id: number; first_name: string; last_name: string; phone: string } | null;
}

export default function AdminSupportPage() {
  const [status, setStatus] = useState("open");
  const [q, setQ] = useState("");
  const debouncedQ = useDebounced(q, 400);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const [detail, setDetail] = useState<SupportDetail | null>(null);
  const [reply, setReply] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (debouncedQ.trim()) query.set("q", debouncedQ.trim());
  query.set("page", String(page));

  const { page: result, loading, error: listError, reload } = useAdminPage<AdminSupportRow>(`/admin/support-messages?${query.toString()}`);
  const rows = result?.items ?? [];
  const meta = result?.meta?.pagination;

  async function open(id: number) {
    setOpenId(id);
    setDetail(null);
    setReply("");
    setError(null);
    const response = await adminApi<SupportDetail>(`/admin/support-messages/${id}`);
    setDetail(response);
    setReply(response.message.reply ?? "");
  }

  async function submitReply() {
    if (!openId) return;
    if (reply.trim().length < 3) {
      setError("پاسخ حداقل ۳ کاراکتر است.");
      return;
    }
    setWorking(true);
    setError(null);
    try {
      await adminApi(`/admin/support-messages/${openId}/reply`, { method: "POST", body: { reply: reply.trim() } });
      setSuccess("پاسخ ثبت شد.");
      setOpenId(null);
      reload();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "ثبت پاسخ انجام نشد.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <AdminPage
      title="پشتیبانی"
      description="پیام‌های کاربران و مهمان‌ها؛ پاسخ‌ها در حساب کاربری نمایش داده می‌شوند."
      actions={
        <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted">
          <RefreshCw className="h-3.5 w-3.5" />
          به‌روزرسانی
        </button>
      }
    >
      {success ? <Alert variant="success">{success}</Alert> : null}
      {listError ? <Alert variant="error">{listError}</Alert> : null}

      <Panel bodyClassName="p-3">
        <FilterBar>
          <SmallInput
            label="جستجو"
            placeholder="موضوع، متن یا شناسه"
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
            <option value="open">باز</option>
            <option value="answered">پاسخ داده</option>
            <option value="closed">بسته</option>
          </SmallSelect>
          <span className="mr-auto text-[10px] text-muted">{meta ? `${faNum(meta.total)} پیام` : ""}</span>
        </FilterBar>
      </Panel>

      <Panel bodyClassName="p-3">
        <TableWrap>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <Th>موضوع</Th>
                <Th>فرستنده</Th>
                <Th>وضعیت</Th>
                <Th>زمان</Th>
                <Th> </Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-10 text-center text-[11px] text-muted">در حال دریافت…</td></tr>
              ) : rows.length === 0 ? (
                <EmptyTable message="پیامی با این فیلترها نیست." colSpan={5} />
              ) : (
                rows.map((row) => (
                  <Tr key={row.id}>
                    <Td>
                      <button type="button" onClick={() => open(row.id)} className="text-right font-bold hover:text-brand">
                        {row.subject}
                      </button>
                      <p className="mt-0.5 line-clamp-1 max-w-[300px] text-[9px] text-muted">{row.message}</p>
                    </Td>
                    <Td className="text-[10px]">
                      {row.user_id ? `${row.first_name} ${row.last_name}` : row.name || "مهمان"}
                      {row.phone ? <p className="mt-0.5 font-mono text-[8px] text-muted" dir="ltr">{row.phone}</p> : null}
                    </Td>
                    <Td><Pill value={row.status} /></Td>
                    <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(row.created_at, true)}</Td>
                    <Td>
                      <button type="button" onClick={() => open(row.id)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted hover:text-brand">
                        <MessageSquare className="h-3 w-3" />
                        پاسخ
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
        open={openId !== null}
        onClose={() => setOpenId(null)}
        title={detail?.message.subject ?? "پیام پشتیبانی"}
        description={detail ? `${detail.user ? `${detail.user.first_name} ${detail.user.last_name}` : detail.message.name || "مهمان"} · ${formatJalali(detail.message.created_at, true)}` : "در حال دریافت…"}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpenId(null)}>بستن</Button>
            <Button onClick={submitReply} loading={working}>
              <Send className="h-3.5 w-3.5" />
              ثبت پاسخ
            </Button>
          </>
        }
      >
        {!detail ? (
          <div className="h-32 animate-pulse rounded-2xl bg-surface-2" />
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl bg-surface-2/50 p-3 text-[11px] leading-7">{detail.message.message}</div>
            <Textarea value={reply} onChange={(event) => setReply(event.target.value.slice(0, 4000))} rows={4} placeholder="پاسخ شما…" />
            {error ? <Alert variant="error">{error}</Alert> : null}
            {detail.message.reply ? (
              <Alert variant="info" title="پاسخ قبلی">
                {detail.message.reply}
              </Alert>
            ) : null}
          </div>
        )}
      </Modal>
    </AdminPage>
  );
}
