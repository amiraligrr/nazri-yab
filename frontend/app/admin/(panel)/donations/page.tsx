"use client";

import { useState } from "react";
import { Download, RefreshCw, ShieldCheck, Eye } from "lucide-react";
import { adminApi, downloadAdminFile, useAdminPage, type AdminDonationRow } from "@/lib/admin";
import { useDebounced } from "@/lib/hooks";
import { faNum, formatJalali, toman } from "@/lib/utils";
import { AdminPage, EmptyTable, FilterBar, Panel, Pagination as Pager, Pill, SmallInput, SmallSelect, TableWrap, Td, Th, Tr, StatTile } from "@/components/admin/admin-ui";
import { Modal } from "@/components/ui/modal";
import { Alert } from "@/components/ui/alert";

interface DonationDetail {
  donation: {
    id: number;
    public_id: string;
    product_id: string;
    amount_toman: number;
    status: string;
    provider: "myket" | "bazaar";
    verification_method: string | null;
    signature_verified: number;
    provider_order_id: string | null;
    show_name: number;
    show_amount: number;
    display_name: string | null;
    failure_reason: string | null;
    payload_json: string | null;
    created_at: string;
    verified_at: string | null;
    user_id: number;
  };
  events: { event: string; detail_json: string | null; created_at: string }[];
  user: { id: number; name: string; phone: string };
}

export default function AdminDonationsPage() {
  const [status, setStatus] = useState("");
  const [store, setStore] = useState("");
  const [q, setQ] = useState("");
  const debouncedQ = useDebounced(q, 400);
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detail, setDetail] = useState<DonationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (store) query.set("store", store);
  if (debouncedQ.trim()) query.set("q", debouncedQ.trim());
  query.set("page", String(page));
  query.set("per_page", "20");

  const { page: result, loading, error, reload } = useAdminPage<AdminDonationRow>(`/admin/donations?${query.toString()}`);
  const rows = result?.items ?? [];
  const meta = result?.meta?.pagination;
  const summary = (result?.meta?.summary ?? {}) as {
    verified_total_toman?: number;
    verified_count?: number;
    failed_count?: number;
    myket_count?: number;
    bazaar_count?: number;
  };

  async function openDetail(id: number) {
    setDetailId(id);
    setDetailLoading(true);
    setDetail(null);
    try {
      const response = await adminApi<DonationDetail>(`/admin/donations/${id}`);
      setDetail(response);
    } finally {
      setDetailLoading(false);
    }
  }

  async function exportCsv() {
    setExporting(true);
    try {
      await downloadAdminFile(`/admin/donations/export.csv?${query.toString()}`, `nazriyab-donations-${Date.now()}.csv`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminPage
      title="مدیریت حمایت‌ها"
      description="پرداخت‌های مایکت پس از بررسی امضای دیجیتال در سرور ثبت می‌شوند. تأیید دستی پرداخت وجود ندارد."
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
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="مجموع حمایت تأییدشده" value={toman(summary.verified_total_toman ?? 0)} tone="success" />
        <StatTile label="تراکنش موفق" value={faNum(summary.verified_count ?? 0)} />
        <StatTile label="تراکنش ناموفق" value={faNum(summary.failed_count ?? 0)} tone={(summary.failed_count ?? 0) > 0 ? "danger" : "default"} />
        <StatTile label="مایکت / بازار" value={`${faNum(summary.myket_count ?? 0)} / ${faNum(summary.bazaar_count ?? 0)}`} tone="brand" />
      </div>

      <Panel bodyClassName="p-3">
        <FilterBar>
          <SmallInput
            label="جستجو"
            placeholder="شناسه تراکنش، سفارش یا موبایل"
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setPage(1);
            }}
            className="w-60"
          />
          <SmallSelect
            label="فروشگاه"
            value={store}
            onChange={(event) => {
              setStore(event.target.value);
              setPage(1);
            }}
          >
            <option value="">همه فروشگاه‌ها</option>
            <option value="myket">مایکت</option>
            <option value="bazaar">بازار</option>
          </SmallSelect>
          <SmallSelect
            label="وضعیت"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">همه</option>
            <option value="verified">تأییدشده</option>
            <option value="failed">ناموفق</option>
            <option value="pending">در انتظار</option>
            <option value="refunded">بازگشتی</option>
          </SmallSelect>
          <span className="mr-auto text-[10px] text-muted">{meta ? `${faNum(meta.total)} تراکنش` : ""}</span>
        </FilterBar>
      </Panel>

      <Panel bodyClassName="p-3">
        {error ? <Alert variant="error">{error}</Alert> : null}
        <TableWrap>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <Th>شناسه</Th>
                <Th>فروشگاه</Th>
                <Th>کاربر</Th>
                <Th>مبلغ</Th>
                <Th>وضعیت</Th>
                <Th>امضا</Th>
                <Th>تاریخ</Th>
                <Th> </Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="py-10 text-center text-[11px] text-muted">در حال دریافت…</td></tr>
              ) : rows.length === 0 ? (
                <EmptyTable message="تراکنشی پیدا نشد." colSpan={8} />
              ) : (
                rows.map((row) => (
                  <Tr key={row.id}>
                    <Td>
                      <p className="font-mono text-[9px]">{row.public_id}</p>
                      <p className="mt-0.5 text-[8px] text-muted">{row.product_id}</p>
                    </Td>
                    <Td>
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${row.provider === "bazaar" ? "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"}`}>
                        {row.provider === "bazaar" ? "بازار" : "مایکت"}
                      </span>
                    </Td>
                    <Td className="text-[10px]">
                      <p>{row.first_name} {row.last_name}</p>
                      <p className="mt-0.5 font-mono text-[8px] text-muted" dir="ltr">{row.phone}</p>
                    </Td>
                    <Td className="font-bold">{toman(row.amount_toman)}</Td>
                    <Td><Pill value={row.status} /></Td>
                    <Td>
                      <span className={Number(row.signature_verified) ? "inline-flex items-center gap-1 text-emerald-600" : "text-rose-600"}>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {Number(row.signature_verified) ? "معتبر" : "نامعتبر"}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(row.created_at, true)}</Td>
                    <Td>
                      <button type="button" onClick={() => openDetail(row.id)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted hover:text-brand">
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
        open={detailId !== null}
        onClose={() => { setDetailId(null); setDetail(null); }}
        title="جزئیات تراکنش"
        description={detail ? `${detail.donation.public_id} · ${detail.user.name}` : "در حال دریافت…"}
        size="lg"
      >
        {detailLoading || !detail ? (
          <div className="h-40 animate-pulse rounded-2xl bg-surface-2" />
        ) : (
          <div className="space-y-3 text-[11px]">
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ["مبلغ", toman(detail.donation.amount_toman)],
                ["فروشگاه", detail.donation.provider === "bazaar" ? "بازار" : "مایکت"],
                ["روش تأیید", detail.donation.verification_method === "server_api" ? "API سرور" : "امضای RSA"],
                ["محصول", detail.donation.product_id],
                ["وضعیت", detail.donation.status],
                ["تأیید امضا", detail.donation.signature_verified ? "بله" : "خیر"],
                ["شناسه سفارش", detail.donation.provider_order_id ?? "—"],
                ["تاریخ ثبت", formatJalali(detail.donation.created_at, true)],
                ["تاریخ تأیید", detail.donation.verified_at ? formatJalali(detail.donation.verified_at, true) : "—"],
                ["نمایش نام/مبلغ", `${detail.donation.show_name ? "نام" : "—"} / ${detail.donation.show_amount ? "مبلغ" : "—"}`],
              ].map(([key, value]) => (
                <div key={key} className="rounded-xl bg-surface-2/40 px-3 py-2">
                  <p className="text-[9px] text-muted">{key}</p>
                  <p className="mt-0.5 font-medium">{value}</p>
                </div>
              ))}
            </div>
            {detail.donation.failure_reason ? (
              <Alert variant="error" title="دلیل شکست">
                {detail.donation.failure_reason}
              </Alert>
            ) : null}
            <div className="rounded-xl border border-line/60 p-3">
              <p className="text-[9px] font-bold text-muted">رویدادها</p>
              <div className="mt-2 space-y-1">
                {detail.events.map((event, index) => (
                  <div key={index} className="flex justify-between text-[9px] text-muted">
                    <span>{event.event}</span>
                    <span>{formatJalali(event.created_at, true)}</span>
                  </div>
                ))}
                {detail.events.length === 0 ? <p className="text-[9px] text-muted">رویدادی ثبت نشده.</p> : null}
              </div>
            </div>
            <Alert variant="info">
              تأیید دستی پرداخت در این سامانه وجود ندارد. فقط نتیجه Verify سمت سرور معتبر است.
            </Alert>
          </div>
        )}
      </Modal>
    </AdminPage>
  );
}
