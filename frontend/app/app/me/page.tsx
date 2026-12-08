"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  HeartHandshake,
  Laptop,
  LogOut,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  ShieldAlert,
  Smartphone,
  Trash2,
  UserRound,
} from "lucide-react";
import { ApiError, api, clearUserToken, getUserToken } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { City, Province, Session, User } from "@/lib/types";
import { faNum, formatJalali, initials, relativeTime } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { ThemeToggle } from "@/components/shared/theme-toggle";

interface MeResponse {
  user: User;
  summary: {
    reports: Record<string, number>;
    donations_total_toman: number;
    active_sessions: number;
  };
  sessions: Session[];
}

export default function AccountPage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const { data, loading, error, reload } = useApi<MeResponse>(loggedIn ? "/users/me" : null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [revoking, setRevoking] = useState<number | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: provinces } = useApi<Province[]>(editOpen ? "/provinces" : null, { auth: "none" });
  const { data: cities } = useApi<City[]>(editOpen && provinceId ? `/cities?province_id=${provinceId}` : null, { auth: "none" });

  useEffect(() => {
    const token = Boolean(getUserToken());
    setLoggedIn(token);
    setChecked(true);
    if (!token) router.replace("/app/onboarding");
  }, [router]);

  useEffect(() => {
    if (!data) return;
    setFirstName(data.user.first_name);
    setLastName(data.user.last_name);
    setAge(String(data.user.age));
    setProvinceId(String(data.user.province.id));
    setCityId(String(data.user.city.id));
  }, [data]);

  const counts = data?.summary.reports ?? {};

  async function saveProfile() {
    setSaving(true);
    setErrors({});
    setFormError(null);

    try {
      await api("/users/me", {
        method: "PATCH",
        body: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          age: Number(age),
          province_id: Number(provinceId),
          city_id: Number(cityId),
        },
      });
      setEditOpen(false);
      reload();
    } catch (exception) {
      if (exception instanceof ApiError) {
        setErrors(exception.fields ?? {});
        setFormError(exception.message);
      } else {
        setFormError("ذخیره تغییرات انجام نشد.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function revoke(sessionId: number) {
    setRevoking(sessionId);
    try {
      await api(`/users/me/sessions/${sessionId}`, { method: "DELETE" });
      reload();
    } finally {
      setRevoking(null);
    }
  }

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // token may already be invalid
    }
    clearUserToken();
    window.dispatchEvent(new CustomEvent("nazri:auth"));
    router.push("/");
  }

  async function deleteAccount() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api("/users/me", { method: "DELETE", body: { confirmation: "DELETE" } });
      clearUserToken();
      window.dispatchEvent(new CustomEvent("nazri:auth"));
      router.push("/");
    } catch (exception) {
      setDeleteError(exception instanceof ApiError ? exception.message : "حذف حساب انجام نشد.");
    } finally {
      setDeleting(false);
    }
  }

  if (!checked) return null;

  if (!loggedIn) {
    return (
      <div className="container-page py-16 text-center">
        <Alert variant="warning">برای دیدن حساب کاربری باید پروفایل بسازی.</Alert>
        <ButtonLink href="/app/onboarding" className="mt-4">
          ساخت پروفایل
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="container-page max-w-4xl pt-6">
      <h1 className="text-xl font-extrabold sm:text-2xl">حساب من</h1>
      <p className="mt-1 text-[12px] text-muted">پروفایل، نشست‌های فعال و تاریخچه فعالیت.</p>

      {error ? (
        <div className="mt-5">
          <Alert variant="error">{error}</Alert>
        </div>
      ) : null}

      {loading || !data ? (
        <div className="mt-5 space-y-3">
          <div className="h-40 animate-pulse rounded-3xl bg-surface-2" />
          <div className="h-28 animate-pulse rounded-3xl bg-surface-2" />
        </div>
      ) : (
        <>
          <section className="card mt-5 overflow-hidden">
            <div className="h-24 bg-gradient-to-l from-brand/20 via-brand/10 to-accent/20" />
            <div className="px-5 pb-5">
              <div className="-mt-8 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-end gap-3">
                  <span className="grid h-16 w-16 place-items-center rounded-2xl border-4 border-surface bg-brand text-xl font-extrabold text-white shadow-soft dark:text-[#06120f]">
                    {initials(data.user.first_name, data.user.last_name)}
                  </span>
                  <div className="pb-1">
                    <h2 className="text-base font-extrabold">
                      {data.user.first_name} {data.user.last_name}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted">
                      <MapPin className="h-3 w-3" />
                      {data.user.province.name}، {data.user.city.name}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-3.5 w-3.5" />
                  ویرایش
                </Button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                <div className="rounded-xl bg-surface-2/50 p-3">
                  <p className="text-muted">گزارش‌ها</p>
                  <p className="mt-1 text-sm font-extrabold">{faNum(counts.total ?? 0)}</p>
                </div>
                <div className="rounded-xl bg-surface-2/50 p-3">
                  <p className="text-muted">تأییدشده</p>
                  <p className="mt-1 text-sm font-extrabold text-emerald-600">{faNum(counts.approved ?? 0)}</p>
                </div>
                <div className="rounded-xl bg-surface-2/50 p-3">
                  <p className="text-muted">در انتظار</p>
                  <p className="mt-1 text-sm font-extrabold text-amber-600">{faNum(counts.pending ?? 0)}</p>
                </div>
                <div className="rounded-xl bg-surface-2/50 p-3">
                  <p className="text-muted">حمایت من</p>
                  <p className="mt-1 text-sm font-extrabold">{faNum(data.summary.donations_total_toman)} ت</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line/70 bg-surface-2/30 p-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-brand" />
                  <span dir="ltr">{data.user.phone}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  <ShieldAlert className="h-3 w-3" />
                  تأیید نشده
                </span>
                <span className="text-[10px] text-muted">تأیید پیامکی فعال نیست؛ شماره فقط برای ارتباطات احتمالی است.</span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  عضویت {formatJalali(data.user.created_at)}
                </span>
                <span>·</span>
                <span>آخرین فعالیت {relativeTime(data.user.last_active_at)}</span>
              </div>
            </div>
          </section>

          <section className="mt-4 grid gap-3 sm:grid-cols-3">
            <Link href="/app/reports" className="card flex items-center gap-3 p-4 transition hover:border-brand/25">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand">
                <BadgeCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[12px] font-bold">گزارش‌های من</p>
                <p className="text-[10px] text-muted">پیگیری وضعیت بررسی</p>
              </div>
            </Link>
            <Link href="/app/support" className="card flex items-center gap-3 p-4 transition hover:border-brand/25">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/15 text-accent">
                <HeartHandshake className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[12px] font-bold">حمایت‌ها</p>
                <p className="text-[10px] text-muted">تاریخچه و رسید</p>
              </div>
            </Link>
            <Link href="/app/support#contact" className="card flex items-center gap-3 p-4 transition hover:border-brand/25">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
                <MessageSquare className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[12px] font-bold">پشتیبانی</p>
                <p className="text-[10px] text-muted">پیام‌ها و پاسخ‌ها</p>
              </div>
            </Link>
          </section>

          <section className="card mt-4 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">نشست‌های فعال</h2>
                <p className="mt-0.5 text-[10px] text-muted">هر دستگاه یک نشست امن دارد؛ می‌توانی بقیه را خارج کنی.</p>
              </div>
              <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[10px] font-bold text-brand">
                {faNum(data.sessions.length)}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {data.sessions.map((session) => (
                <div key={session.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line/60 bg-surface-2/25 p-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-surface text-muted">
                      {session.platform === "android" ? <Smartphone className="h-4 w-4" /> : <Laptop className="h-4 w-4" />}
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold">
                        {session.device_label || (session.platform === "android" ? "اپلیکیشن اندروید" : "مرورگر")}
                        {session.current ? <span className="mr-1.5 text-[9px] font-bold text-brand">(این دستگاه)</span> : null}
                      </p>
                      <p className="mt-0.5 text-[9px] text-muted">
                        آخرین استفاده {relativeTime(session.last_used_at)} · انقضا {formatJalali(session.expires_at)}
                      </p>
                    </div>
                  </div>
                  {!session.current ? (
                    <button
                      type="button"
                      onClick={() => revoke(session.id)}
                      disabled={revoking === session.id}
                      className="rounded-lg border border-line px-2.5 py-1.5 text-[9px] font-bold text-rose-600 disabled:opacity-50"
                    >
                      خروج
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          <section className="card mt-4 p-5">
            <h2 className="text-sm font-bold">تنظیمات</h2>
            <div className="mt-3 flex items-center justify-between rounded-2xl border border-line/60 p-3">
              <span className="text-[11px] font-medium">حالت نمایش (روشن / تاریک)</span>
              <ThemeToggle />
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={logout}
                className="flex items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 text-[12px] font-semibold text-ink transition hover:bg-surface-2"
              >
                <LogOut className="h-4 w-4" />
                خروج از حساب
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="flex items-center justify-center gap-2 rounded-2xl border border-rose-200 px-4 py-3 text-[12px] font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/20 dark:hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" />
                حذف حساب
              </button>
            </div>
          </section>
        </>
      )}

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="ویرایش پروفایل"
        description="شماره موبایل قابل تغییر نیست؛ تأیید پیامکی هم فعال نیست."
        footer={
          <>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              انصراف
            </Button>
            <Button onClick={saveProfile} loading={saving}>
              ذخیره تغییرات
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نام" error={errors.first_name}>
              <Input value={firstName} onChange={(event) => setFirstName(event.target.value)} />
            </Field>
            <Field label="نام خانوادگی" error={errors.last_name}>
              <Input value={lastName} onChange={(event) => setLastName(event.target.value)} />
            </Field>
          </div>
          <Field label="سن" error={errors.age}>
            <Input value={age} onChange={(event) => setAge(event.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="استان" error={errors.province_id}>
              <Select
                value={provinceId}
                onChange={(event) => {
                  setProvinceId(event.target.value);
                  setCityId("");
                }}
              >
                {provinces?.map((province) => (
                  <option key={province.id} value={province.id}>
                    {province.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="شهر" error={errors.city_id}>
              <Select value={cityId} onChange={(event) => setCityId(event.target.value)}>
                {cities?.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {formError ? <Alert variant="error">{formError}</Alert> : null}
        </div>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="حذف حساب"
        description="این عملیات نشست‌های شما را می‌بندد و حساب را غیرفعال می‌کند."
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              انصراف
            </Button>
            <Button variant="danger" onClick={deleteAccount} loading={deleting} disabled={confirmText !== "DELETE"}>
              حذف نهایی
            </Button>
          </>
        }
      >
        <Alert variant="warning" title="قبل از ادامه بخوان">
          سوابق گزارش‌ها برای بررسی‌های قانونی و جلوگیری از سوءاستفاده نگه داشته می‌شود. حذف حساب باعث حذف فوری گزارش‌های
          تأییدشده از نقشه نمی‌شود. برای حذف کامل داده‌ها با پشتیبانی تماس بگیر.
        </Alert>
        <div className="mt-4">
          <Field label="برای تأیید، عبارت DELETE را تایپ کن">
            <Input value={confirmText} onChange={(event) => setConfirmText(event.target.value)} dir="ltr" className="text-left" />
          </Field>
        </div>
        {deleteError ? (
          <div className="mt-3">
            <Alert variant="error">{deleteError}</Alert>
          </div>
        ) : null}
      </Modal>

      <div className="mt-6 flex justify-center">
        <Link href="/app" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand">
          بازگشت به نذری‌ها
          <ArrowLeft className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
