"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Ban, CheckCircle2, Laptop, LogOut, Phone, ShieldAlert, Smartphone, Trash2 } from "lucide-react";
import { adminApi, useAdminApi } from "@/lib/admin";
import { useQueryParam } from "@/lib/use-query";
import { faNum, formatJalali, initials } from "@/lib/utils";
import { AdminPage, Panel, Pill } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";

interface UserDetail {
  user: {
    id: number;
    first_name: string;
    last_name: string;
    phone: string;
    age: number;
    status: string;
    phone_verified: boolean;
    province: string;
    city: string;
    created_at: string;
    last_active_at: string | null;
    terms_version: string;
    privacy_version: string;
    donations_total: number;
  };
  sessions: { id: number; device_label: string | null; platform: string; created_at: string; last_used_at: string; expires_at: string }[];
  reports: { public_id: string; title: string; status: string; created_at: string }[];
  donations: { public_id: string; product_id: string; amount_toman: number; status: string; created_at: string }[];
}

export default function AdminUserDetailPage() {
  const id = useQueryParam("id");
  const { data, loading, error, reload } = useAdminApi<UserDetail>(id ? `/admin/users/${id}` : null);
  const [modal, setModal] = useState<"block" | "delete" | null>(null);
  const [reason, setReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  async function setStatus(status: "active" | "blocked") {
    if (!id) return;
    setWorking(true);
    setActionError(null);
    try {
      await adminApi(`/admin/users/${id}/status`, { method: "PATCH", body: { status, reason: reason.trim() || undefined } });
      setSuccess(status === "blocked" ? "حساب مسدود و نشست‌ها بسته شد." : "حساب رفع مسدودی شد.");
      setModal(null);
      setReason("");
      reload();
    } catch (exception) {
      setActionError(exception instanceof Error ? exception.message : "اقدام انجام نشد.");
    } finally {
      setWorking(false);
    }
  }

  async function revokeSessions() {
    if (!id) return;
    setWorking(true);
    try {
      await adminApi(`/admin/users/${id}/sessions`, { method: "DELETE" });
      setSuccess("همه نشست‌های فعال بسته شدند.");
      reload();
    } finally {
      setWorking(false);
    }
  }

  async function deleteUser() {
    if (!id) return;
    setWorking(true);
    setActionError(null);
    try {
      await adminApi(`/admin/users/${id}`, { method: "DELETE" });
      setSuccess("حساب غیرفعال شد. سوابق گزارش‌ها حفظ می‌شود.");
      setModal(null);
      reload();
    } catch (exception) {
      setActionError(exception instanceof Error ? exception.message : "حذف انجام نشد.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <AdminPage
      title={data ? `${data.user.first_name} ${data.user.last_name}` : "جزئیات کاربر"}
      description={data ? `شناسه ${data.user.id} · ${data.user.province}، ${data.user.city}` : "در حال دریافت…"}
      actions={
        <Link href="/admin/users" className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted">
          <ArrowRight className="h-3.5 w-3.5" />
          بازگشت
        </Link>
      }
    >
      {success ? <Alert variant="success">{success}</Alert> : null}
      {error ? <Alert variant="error">{error}</Alert> : null}

      {loading || !data ? (
        <div className="h-72 animate-pulse rounded-3xl bg-surface-2" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px] lg:items-start">
          <div className="space-y-4">
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-lg font-extrabold text-white dark:text-[#06120f]">
                    {initials(data.user.first_name, data.user.last_name)}
                  </span>
                  <div>
                    <p className="text-base font-extrabold">{data.user.first_name} {data.user.last_name}</p>
                    <p className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-muted" dir="ltr">
                      <Phone className="h-3 w-3" />
                      {data.user.phone}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Pill value={data.user.status} />
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[8px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                        موبایل تأیید نشده
                      </span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-surface-2/50 px-4 py-2">
                    <p className="text-[9px] text-muted">گزارش‌ها</p>
                    <p className="mt-0.5 text-sm font-bold">{faNum(data.reports.length)}</p>
                  </div>
                  <div className="rounded-xl bg-surface-2/50 px-4 py-2">
                    <p className="text-[9px] text-muted">حمایت</p>
                    <p className="mt-0.5 text-sm font-bold">{faNum(data.user.donations_total)}</p>
                  </div>
                  <div className="rounded-xl bg-surface-2/50 px-4 py-2">
                    <p className="text-[9px] text-muted">نشست</p>
                    <p className="mt-0.5 text-sm font-bold">{faNum(data.sessions.length)}</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 grid gap-2 text-[10px] sm:grid-cols-2">
                <div className="rounded-xl bg-surface-2/40 p-2.5">
                  <span className="text-muted">عضویت: </span>
                  {formatJalali(data.user.created_at)}
                </div>
                <div className="rounded-xl bg-surface-2/40 p-2.5">
                  <span className="text-muted">آخرین فعالیت: </span>
                  {data.user.last_active_at ? formatJalali(data.user.last_active_at, true) : "—"}
                </div>
                <div className="rounded-xl bg-surface-2/40 p-2.5">
                  <span className="text-muted">نسخه قوانین پذیرفته: </span>
                  {data.user.terms_version}
                </div>
                <div className="rounded-xl bg-surface-2/40 p-2.5">
                  <span className="text-muted">نسخه حریم خصوصی: </span>
                  {data.user.privacy_version}
                </div>
              </div>
            </Panel>

            <Panel title="گزارش‌های اخیر" description="۱۰ گزارش آخر کاربر">
              <div className="space-y-1.5">
                {data.reports.length === 0 ? <p className="py-3 text-center text-[10px] text-muted">گزارشی ثبت نشده.</p> : null}
                {data.reports.map((report) => (
                  <div key={report.public_id} className="flex items-center justify-between gap-2 rounded-xl border border-line/50 px-3 py-2">
                    <div>
                      <p className="text-[11px] font-medium">{report.title}</p>
                      <p className="mt-0.5 font-mono text-[8px] text-muted">{report.public_id}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Pill value={report.status} />
                      <span className="text-[8px] text-muted">{formatJalali(report.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="حمایت‌ها">
              {data.donations.length === 0 ? (
                <p className="py-3 text-center text-[10px] text-muted">حمایتی ثبت نشده.</p>
              ) : (
                <div className="space-y-1.5">
                  {data.donations.map((donation) => (
                    <div key={donation.public_id} className="flex items-center justify-between rounded-xl border border-line/50 px-3 py-2 text-[10px]">
                      <span className="font-bold">{faNum(donation.amount_toman)} تومان</span>
                      <span className="text-muted">{donation.product_id}</span>
                      <Pill value={donation.status} />
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-[80px]">
            <Panel title="نشست‌های فعال">
              <div className="space-y-2">
                {data.sessions.map((session) => (
                  <div key={session.id} className="flex items-center gap-2 rounded-xl border border-line/50 p-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-surface-2 text-muted">
                      {session.platform === "android" ? <Smartphone className="h-4 w-4" /> : <Laptop className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10px] font-medium">{session.device_label || session.platform}</p>
                      <p className="mt-0.5 text-[8px] text-muted">آخرین استفاده {formatJalali(session.last_used_at, true)}</p>
                    </div>
                  </div>
                ))}
                {data.sessions.length === 0 ? <p className="py-2 text-center text-[10px] text-muted">نشست فعالی نیست.</p> : null}
              </div>
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={revokeSessions} loading={working}>
                <LogOut className="h-3.5 w-3.5" />
                بستن همه نشست‌ها
              </Button>
            </Panel>

            <Panel title="اقدامات">
              <div className="space-y-2">
                {data.user.status === "active" ? (
                  <Button variant="danger" size="sm" className="w-full" onClick={() => setModal("block")}>
                    <Ban className="h-3.5 w-3.5" />
                    مسدود کردن حساب
                  </Button>
                ) : (
                  <Button size="sm" className="w-full" onClick={() => setStatus("active")} loading={working}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    رفع مسدودی
                  </Button>
                )}
                <Button variant="outline" size="sm" className="w-full" onClick={() => setModal("delete")}>
                  <Trash2 className="h-3.5 w-3.5" />
                  حذف حساب
                </Button>
              </div>
              <div className="mt-3 rounded-xl bg-surface-2/40 p-2.5 text-[9px] leading-5 text-muted">
                <ShieldAlert className="mb-1 h-3 w-3 text-amber-500" />
                مسدودسازی بلافاصله همه نشست‌ها را می‌بندد. تمام اقدامات در Audit Log ثبت می‌شود.
              </div>
            </Panel>
          </aside>
        </div>
      )}

      <Modal
        open={modal === "block"}
        onClose={() => setModal(null)}
        title="مسدود کردن حساب"
        description="کاربر بلافاصله از همه دستگاه‌ها خارج می‌شود."
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(null)}>انصراف</Button>
            <Button variant="danger" onClick={() => setStatus("blocked")} loading={working}>مسدود کن</Button>
          </>
        }
      >
        <Textarea value={reason} onChange={(event) => setReason(event.target.value.slice(0, 300))} placeholder="دلیل مسدودسازی (اختیاری، برای Audit Log)" rows={3} />
        {actionError ? <Alert variant="error" className="mt-2">{actionError}</Alert> : null}
      </Modal>

      <Modal
        open={modal === "delete"}
        onClose={() => setModal(null)}
        title="حذف حساب"
        description="حساب غیرفعال می‌شود و نشست‌ها بسته می‌شوند. سوابق گزارش‌ها برای بررسی حفظ می‌شود."
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(null)}>انصراف</Button>
            <Button variant="danger" onClick={deleteUser} loading={working}>حذف کن</Button>
          </>
        }
      >
        <Alert variant="warning">این اقدام برگشت‌پذیر نیست. برای حذف کامل داده‌ها باید درخواست کاربر و الزامات قانونی بررسی شود.</Alert>
        {actionError ? <Alert variant="error" className="mt-2">{actionError}</Alert> : null}
      </Modal>
    </AdminPage>
  );
}
