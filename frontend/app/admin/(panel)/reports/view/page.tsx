"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Flag,
  MapPin,
  Phone,
  RotateCcw,
  ShieldAlert,
  UserRound,
  X,
} from "lucide-react";
import { API_BASE } from "@/lib/api";
import { adminApi, useAdminApi, type AdminReportDetail } from "@/lib/admin";
import { useQueryParam } from "@/lib/use-query";
import { faNum, formatJalali, formatTime } from "@/lib/utils";
import { OWNERSHIP_LABELS, FOOD_LABELS, REPORT_TYPE_LABELS } from "@/lib/labels";
import { AuthImage } from "@/components/admin/auth-image";
import { AdminPage, Panel, Pill } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { NazriMap } from "@/components/map/nazri-map";

type ActionType = "approve" | "reject" | "revision" | "close";

export default function AdminReportDetailPage() {
  const id = useQueryParam("id");
  const router = useRouter();
  const { data: report, loading, error, reload } = useAdminApi<AdminReportDetail>(id ? `/admin/reports/${id}` : null);
  const [action, setAction] = useState<ActionType | null>(null);
  const [reason, setReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [closure, setClosure] = useState<{ publicId: string; action: "approve" | "reject" } | null>(null);
  const [closureNote, setClosureNote] = useState("");

  const actionTitles: Record<ActionType, string> = {
    approve: "تأیید گزارش",
    reject: "رد گزارش",
    revision: "ارجاع برای اصلاح",
    close: "پایان فعالیت محل",
  };

  async function submitAction() {
    if (!report || !action) return;
    if ((action === "reject" || action === "revision" || action === "close") && reason.trim().length < 3) {
      setActionError("توضیح دلیل الزامی است (حداقل ۳ کاراکتر).");
      return;
    }

    setActionLoading(true);
    setActionError(null);
    try {
      const endpoints: Record<ActionType, string> = {
        approve: `/admin/reports/${id}/approve`,
        reject: `/admin/reports/${id}/reject`,
        revision: `/admin/reports/${id}/needs-revision`,
        close: `/admin/reports/${id}/close`,
      };
      const bodies: Record<ActionType, Record<string, unknown>> = {
        approve: { note: reason.trim() || undefined },
        reject: { reason: reason.trim() },
        revision: { reason: reason.trim() },
        close: { reason: reason.trim() },
      };
      await adminApi(endpoints[action], { method: "POST", body: bodies[action] });
      setSuccess("اقدام با موفقیت ثبت و در Audit Log ذخیره شد.");
      setAction(null);
      setReason("");
      reload();
    } catch (exception) {
      setActionError(exception instanceof Error ? exception.message : "اقدام انجام نشد.");
    } finally {
      setActionLoading(false);
    }
  }

  async function submitClosure() {
    if (!closure) return;
    setActionLoading(true);
    try {
      if (closure.action === "approve") {
        await adminApi(`/admin/reports/closure-requests/${closure.publicId}/approve`, {
          method: "POST",
          body: { note: closureNote.trim() || undefined },
        });
      } else {
        if (closureNote.trim().length < 3) {
          setActionError("دلیل رد الزامی است.");
          setActionLoading(false);
          return;
        }
        await adminApi(`/admin/reports/closure-requests/${closure.publicId}/reject`, {
          method: "POST",
          body: { note: closureNote.trim() },
        });
      }
      setSuccess("درخواست پایان فعالیت بررسی شد.");
      setClosure(null);
      setClosureNote("");
      reload();
    } catch (exception) {
      setActionError(exception instanceof Error ? exception.message : "اقدام انجام نشد.");
    } finally {
      setActionLoading(false);
    }
  }

  if (!id) {
    return (
      <div className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">
        شناسه گزارش مشخص نیست.
        <div className="mt-3">
          <Link href="/admin/reports" className="font-bold text-brand">
            بازگشت
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AdminPage
      title={report?.title ?? "جزئیات گزارش"}
      description={report ? `${report.province.name}، ${report.city.name} · شناسه ${report.public_id}` : "در حال دریافت…"}
      actions={
        <>
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            بازگشت
          </Link>
          {report ? <Pill value={report.status} /> : null}
        </>
      }
    >
      {success ? (
        <Alert variant="success" title="ثبت شد">
          {success}
        </Alert>
      ) : null}
      {error ? <Alert variant="error">{error}</Alert> : null}

      {loading || !report ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="h-96 animate-pulse rounded-3xl bg-surface-2" />
          <div className="h-96 animate-pulse rounded-3xl bg-surface-2" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px] lg:items-start">
          <div className="space-y-4">
            {report.moderation_status === "flagged" ? (
              <Alert variant="warning" title="مورد مشکوک فیلترینگ">
                این گزارش در بررسی خودکار علامت خورده است. {report.moderation_summary ?? ""} — تصمیم نهایی با مدیر است.
              </Alert>
            ) : null}
            {report.rejection_reason ? (
              <Alert variant="error" title="دلیل/توضیح قبلی">
                {report.rejection_reason}
              </Alert>
            ) : null}

            <Panel title="تصاویر گزارش" description={`${faNum(report.images.length)} تصویر`}>
              {report.images.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-3">
                  {report.images.map((image) => (
                    <AuthImage
                      key={image.id}
                      src={`${API_BASE}/admin/reports/images/${image.id}`}
                      alt={report.title}
                      className="aspect-[4/3] w-full rounded-2xl object-cover"
                    />
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-[10px] text-muted">تصویری بارگذاری نشده است.</p>
              )}
            </Panel>

            <Panel title="اطلاعات محل">
              <dl className="grid gap-3 text-[11px] sm:grid-cols-2">
                {[
                  ["نوع", REPORT_TYPE_LABELS[report.report_type as keyof typeof REPORT_TYPE_LABELS] ?? report.report_type],
                  ["مالکیت", OWNERSHIP_LABELS[report.ownership as keyof typeof OWNERSHIP_LABELS] ?? report.ownership],
                  ["غذا", `${report.menu} · ${FOOD_LABELS[report.food_category as keyof typeof FOOD_LABELS] ?? report.food_category}`],
                  ["بازدید", faNum(report.view_count)],
                  ["شروع", `${formatJalali(report.starts_at)} · ${formatTime(report.starts_at)}`],
                  ["پایان", `${formatJalali(report.ends_at)} · ${formatTime(report.ends_at)}`],
                ].map(([key, value]) => (
                  <div key={key} className="rounded-xl bg-surface-2/40 px-3 py-2">
                    <dt className="text-[9px] text-muted">{key}</dt>
                    <dd className="mt-1 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-3 rounded-xl border border-line/60 p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-bold text-muted">
                  <MapPin className="h-3.5 w-3.5 text-brand" />
                  {report.address}
                </p>
                <div className="mt-2 h-52 overflow-hidden rounded-xl">
                  <NazriMap
                    points={[
                      {
                        id: report.public_id,
                        lat: report.latitude,
                        lng: report.longitude,
                        title: report.title,
                        subtitle: report.menu,
                        kind: report.report_type as never,
                      },
                    ]}
                    lat={report.latitude}
                    lng={report.longitude}
                    zoom={15}
                    interactive={false}
                  />
                </div>
              </div>

              {report.description ? (
                <div className="mt-3 rounded-xl bg-surface-2/40 p-3 text-[11px] leading-7">
                  <p className="mb-1 text-[9px] font-bold text-muted">توضیحات کاربر</p>
                  {report.description}
                </div>
              ) : null}
            </Panel>

            <Panel title="تاریخچه وضعیت" description="از ثبت تا آخرین تغییر">
              <div className="space-y-2">
                {report.history.map((item, index) => (
                  <div key={index} className="flex items-start gap-2.5 rounded-xl border border-line/50 p-2.5">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                      <Clock3 className="h-3 w-3" />
                    </span>
                    <div className="flex-1">
                      <p className="text-[10px] font-semibold">
                        {item.from_status ? `${item.from_status} ← ` : ""}
                        {item.to_status}
                      </p>
                      {item.reason ? <p className="mt-0.5 text-[9px] text-muted">{item.reason}</p> : null}
                    </div>
                    <span className="shrink-0 text-[8px] text-muted">{formatJalali(item.created_at, true)}</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="درخواست‌های پایان فعالیت" description="بررسی درخواست‌های کاربران برای این محل">
              {report.closure_requests.length === 0 ? (
                <p className="py-4 text-center text-[10px] text-muted">درخواستی ثبت نشده است.</p>
              ) : (
                <div className="space-y-2">
                  {report.closure_requests.map((request) => (
                    <div key={request.public_id} className="rounded-xl border border-line/60 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Pill value={request.status} />
                          <span className="text-[10px] font-medium">{request.first_name} {request.last_name}</span>
                        </div>
                        <span className="text-[8px] text-muted">{formatJalali(request.created_at, true)}</span>
                      </div>
                      {request.reason ? <p className="mt-2 text-[10px] leading-6 text-muted">{request.reason}</p> : null}
                      {request.status === "pending" ? (
                        <div className="mt-2 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setClosure({ publicId: request.public_id, action: "approve" });
                              setClosureNote("");
                              setActionError(null);
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[9px] font-bold text-white"
                          >
                            تأیید پایان فعالیت
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setClosure({ publicId: request.public_id, action: "reject" });
                              setClosureNote("");
                              setActionError(null);
                            }}
                            className="rounded-lg border border-line px-3 py-1.5 text-[9px] font-bold text-rose-600"
                          >
                            رد درخواست
                          </button>
                        </div>
                      ) : request.review_note ? (
                        <p className="mt-2 rounded-lg bg-surface-2/50 px-2 py-1.5 text-[9px] text-muted">{request.review_note}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-[80px]">
            <Panel title="گزارش‌دهنده">
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand">
                  <UserRound className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold">{report.user.first_name} {report.user.last_name}</p>
                  <p className="mt-0.5 flex items-center gap-1 font-mono text-[9px] text-muted" dir="ltr">
                    <Phone className="h-3 w-3" />
                    {report.user.phone}
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[9px]">
                <div className="rounded-lg bg-surface-2/40 p-2">
                  <p className="text-muted">شهر کاربر</p>
                  <p className="mt-1 font-medium">{report.user.city}</p>
                </div>
                <div className="rounded-lg bg-surface-2/40 p-2">
                  <p className="text-muted">عضویت</p>
                  <p className="mt-1 font-medium">{formatJalali(report.user.created_at)}</p>
                </div>
              </div>
              <Link
                href={`/admin/users/view?id=${report.user.id}`}
                className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-xl border border-line py-2 text-[9px] font-semibold text-muted hover:text-brand"
              >
                مشاهده کاربر
                <ArrowRight className="h-3 w-3" />
              </Link>
            </Panel>

            <Panel title="تصمیم مدیریت">
              <div className="space-y-2">
                {["pending", "needs_revision"].includes(report.status) ? (
                  <>
                    <Button size="sm" className="w-full" onClick={() => { setAction("approve"); setReason(""); setActionError(null); }}>
                      <Check className="h-3.5 w-3.5" />
                      تأیید و انتشار
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => { setAction("revision"); setReason(""); setActionError(null); }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      نیاز به اصلاح
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      className="w-full"
                      onClick={() => { setAction("reject"); setReason(""); setActionError(null); }}
                    >
                      <X className="h-3.5 w-3.5" />
                      رد گزارش
                    </Button>
                  </>
                ) : report.status === "approved" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => { setAction("close"); setReason(""); setActionError(null); }}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    پایان فعالیت محل
                  </Button>
                ) : (
                  <p className="rounded-xl bg-surface-2/50 p-3 text-center text-[10px] text-muted">
                    این گزارش در وضعیت {report.status} است و اقدام جدیدی لازم ندارد.
                  </p>
                )}
              </div>
              <div className="mt-3 rounded-xl bg-surface-2/40 p-2.5 text-[9px] leading-5 text-muted">
                <ShieldAlert className="mb-1 h-3 w-3 text-amber-500" />
                هر اقدام مدیر در Audit Log ثبت می‌شود. تأیید گزارش به معنای تأیید کیفیت غذا یا مجوز محل نیست.
              </div>
            </Panel>

            {report.status === "approved" ? (
              <Panel title="نمایش عمومی">
                <Link
                  href={`/app/report?id=${report.public_id}`}
                  target="_blank"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-line py-2 text-[10px] font-semibold text-brand"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  مشاهده صفحه عمومی
                </Link>
              </Panel>
            ) : null}
          </aside>
        </div>
      )}

      <Modal
        open={action !== null}
        onClose={() => setAction(null)}
        title={action ? actionTitles[action] : ""}
        description="این اقدام بلافاصله روی وضعیت گزارش اثر می‌گذارد و در Audit Log ثبت می‌شود."
        footer={
          <>
            <Button variant="outline" onClick={() => setAction(null)}>
              انصراف
            </Button>
            <Button
              onClick={submitAction}
              loading={actionLoading}
              variant={action === "reject" || action === "close" ? "danger" : "primary"}
            >
              تأیید اقدام
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {action === "approve" ? (
            <p className="text-[12px] leading-7 text-muted">گزارش روی نقشه عمومی نمایش داده می‌شود. مطمئن شو اطلاعات و زمان فعالیت درست است.</p>
          ) : (
            <p className="text-[12px] leading-7 text-muted">
              {action === "close" ? "محل از نقشه فعال حذف می‌شود، اما سابقه آن حفظ می‌شود." : "توضیح را برای کاربر بنویس؛ در پروفایل او نمایش داده می‌شود."}
            </p>
          )}
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value.slice(0, 500))}
            placeholder={action === "approve" ? "یادداشت اختیاری برای Audit Log" : "دلیل / توضیح برای کاربر"}
            rows={4}
          />
          {actionError ? <Alert variant="error">{actionError}</Alert> : null}
        </div>
      </Modal>

      <Modal
        open={closure !== null}
        onClose={() => setClosure(null)}
        title={closure?.action === "approve" ? "تأیید پایان فعالیت" : "رد درخواست پایان فعالیت"}
        description="تصمیم شما در تاریخچه گزارش و Audit Log ثبت می‌شود."
        footer={
          <>
            <Button variant="outline" onClick={() => setClosure(null)}>
              انصراف
            </Button>
            <Button onClick={submitClosure} loading={actionLoading} variant={closure?.action === "reject" ? "danger" : "primary"}>
              ثبت تصمیم
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Textarea
            value={closureNote}
            onChange={(event) => setClosureNote(event.target.value.slice(0, 500))}
            placeholder={closure?.action === "approve" ? "یادداشت اختیاری" : "دلیل رد الزامی است"}
            rows={4}
          />
          {actionError ? <Alert variant="error">{actionError}</Alert> : null}
        </div>
      </Modal>
    </AdminPage>
  );
}
