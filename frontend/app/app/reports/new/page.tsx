"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Clock3,
  ImagePlus,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { ApiError, api, getUserToken } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { City, Province, ReportDetail } from "@/lib/types";
import { FOOD_LABELS, OWNERSHIP_LABELS, REPORT_TYPE_LABELS } from "@/lib/labels";
import { cn, faNum } from "@/lib/utils";
import { JalaliDateInput } from "@/components/ui/jalali-date";
import { todayIso } from "@/lib/jalali";
import { NazriMap } from "@/components/map/nazri-map";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { Logo } from "@/components/shared/logo";

const steps = ["نوع محل", "جزئیات", "موقعیت", "زمان فعالیت", "تصویر و ارسال"];

const initialValues = {
  report_type: "nazri",
  ownership: "not_own",
  title: "",
  menu: "",
  food_category: "hot_meal",
  description: "",
  province_id: "",
  city_id: "",
  address: "",
  latitude: null as number | null,
  longitude: null as number | null,
  startDate: todayIso(),
  startTime: "18:00",
  endDate: todayIso(),
  endTime: "21:00",
};

export default function NewReportPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<ReportDetail | null>(null);
  const [imageWarning, setImageWarning] = useState<string | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [mapCenter, setMapCenter] = useState({ lat: 35.6892, lng: 51.389 });
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const idempotencyRef = useRef<string>("");

  const { data: provinces } = useApi<Province[]>("/provinces", { auth: "none" });
  const { data: cities } = useApi<City[]>(values.province_id ? `/cities?province_id=${values.province_id}` : null, { auth: "none" });

  useEffect(() => {
    setLoggedIn(Boolean(getUserToken()));
    setAuthChecked(true);
    idempotencyRef.current = crypto.randomUUID();
  }, []);

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [images]);

  useEffect(() => {
    const city = cities?.find((item) => String(item.id) === String(values.city_id));
    if (city?.latitude && city?.longitude) {
      setMapCenter({ lat: city.latitude, lng: city.longitude });
    }
  }, [cities, values.city_id]);

  const selectedProvince = provinces?.find((province) => String(province.id) === String(values.province_id));

  function update<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      const next = { ...previous };
      delete next[key as string];
      return next;
    });
  }

  function locate() {
    setGeoMessage(null);
    if (!navigator.geolocation) {
      setGeoMessage("مرورگر از موقعیت مکانی پشتیبانی نمی‌کند؛ نقطه را روی نقشه انتخاب کنید.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setMapCenter({ lat: latitude, lng: longitude });
        update("latitude", Number(latitude.toFixed(7)));
        update("longitude", Number(longitude.toFixed(7)));
      },
      () => setGeoMessage("اجازه موقعیت داده نشد؛ می‌توانید نقطه را روی نقشه انتخاب کنید."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  function validate(current: number): boolean {
    const next: Record<string, string> = {};

    if (current === 1) {
      if (values.title.trim().length < 3) next.title = "عنوان باید حداقل ۳ کاراکتر باشد.";
      if (values.menu.trim().length < 2) next.menu = "نوع غذا یا پذیرایی را وارد کنید.";
      if (values.description.length > 1000) next.description = "توضیحات حداکثر ۱۰۰۰ کاراکتر است.";
    }

    if (current === 2) {
      if (!values.province_id) next.province_id = "استان را انتخاب کنید.";
      if (!values.city_id) next.city_id = "شهر را انتخاب کنید.";
      if (values.address.trim().length < 5) next.address = "آدرس را کامل‌تر وارد کنید.";
      if (values.latitude === null || values.longitude === null) next.location = "نقطه محل را روی نقشه انتخاب کنید.";
    }

    if (current === 3) {
      const start = new Date(`${values.startDate}T${values.startTime}:00`);
      const end = new Date(`${values.endDate}T${values.endTime}:00`);
      const now = new Date();

      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        next.starts_at = "زمان شروع و پایان را کامل وارد کنید.";
      } else {
        if (end <= start) next.ends_at = "زمان پایان باید بعد از شروع باشد.";
        if (end < now) next.ends_at = "زمان پایان نمی‌تواند گذشته باشد.";
        if (start < new Date(now.getTime() - 3 * 86400000)) next.starts_at = "شروع نمی‌تواند بیش از ۳ روز قبل باشد.";
        if (end.getTime() - start.getTime() > 14 * 86400000) next.ends_at = "مدت فعالیت حداکثر ۱۴ روز است.";
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function nextStep() {
    if (!validate(step)) return;
    setStep((value) => Math.min(steps.length - 1, value + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function previousStep() {
    setErrors({});
    setStep((value) => Math.max(0, value - 1));
  }

  function pickImages(files: FileList | null) {
    if (!files) return;
    const accepted: File[] = [];
    for (const file of Array.from(files)) {
      if (images.length + accepted.length >= 3) break;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) continue;
      if (file.size > 5 * 1024 * 1024) continue;
      accepted.push(file);
    }
    setImages((previous) => [...previous, ...accepted].slice(0, 3));
  }

  async function submit() {
    if (!validate(3)) {
      setStep(3);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload = {
      report_type: values.report_type,
      ownership: values.ownership,
      title: values.title.trim(),
      menu: values.menu.trim(),
      food_category: values.food_category,
      description: values.description.trim() || null,
      province_id: Number(values.province_id),
      city_id: Number(values.city_id),
      address: values.address.trim(),
      latitude: values.latitude,
      longitude: values.longitude,
      starts_at: `${values.startDate} ${values.startTime}`,
      ends_at: `${values.endDate} ${values.endTime}`,
    };

    try {
      const report = await api<ReportDetail>("/reports", {
        method: "POST",
        idempotencyKey: idempotencyRef.current,
        body: payload,
      });

      for (const image of images) {
        try {
          const form = new FormData();
          form.append("image", image);
          await api(`/reports/${report.public_id}/images`, { method: "POST", body: form });
        } catch {
          setImageWarning("گزارش ثبت شد، اما بارگذاری یکی از تصاویر انجام نشد. می‌توانید بعداً از صفحه گزارش اضافه کنید.");
        }
      }

      setCreated(report);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldMap: Record<string, number> = {
          title: 1, menu: 1, description: 1, province_id: 2, city_id: 2, address: 2, location: 2,
          latitude: 2, longitude: 2, starts_at: 3, ends_at: 3,
        };
        const fieldErrors = error.fields ?? {};
        const firstField = Object.keys(fieldErrors).find((key) => fieldMap[key] !== undefined);
        if (firstField) setStep(fieldMap[firstField]);
        setErrors(fieldErrors);
        setFormError(error.message);
      } else {
        setFormError("ثبت گزارش انجام نشد. دوباره تلاش کنید.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!authChecked) {
    return <div className="container-page py-20 text-center text-sm text-muted">در حال بررسی نشست…</div>;
  }

  if (!loggedIn) {
    return (
      <div className="container-page flex flex-col items-center py-16 text-center">
        <Logo />
        <span className="mt-8 grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-brand">
          <ShieldCheck className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-xl font-extrabold">برای ثبت نذری، اول پروفایلت را بساز</h1>
        <p className="mt-2 max-w-md text-sm leading-7 text-muted">
          ثبت گزارش نیاز به حساب دارد تا بتوانی وضعیت بررسی و تاریخچه‌اش را ببینی. ساخت پروفایل کمتر از یک دقیقه است.
        </p>
        <div className="mt-6 flex gap-2">
          <Button onClick={() => router.push("/app/onboarding")}>ساخت پروفایل</Button>
          <Button variant="outline" onClick={() => router.push("/app")}>
            بازگشت
          </Button>
        </div>
      </div>
    );
  }

  if (created) {
    return (
      <div className="container-page max-w-xl py-14">
        <div className="card p-7 text-center sm:p-9">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <h1 className="mt-5 text-xl font-extrabold">گزارش تو ثبت شد</h1>
          <p className="mt-2 text-[13px] leading-7 text-muted">
            گزارش با شناسه <span className="font-mono font-bold text-ink">{created.public_id}</span> در صف بررسی قرار گرفت.
            بعد از تأیید تیم، روی نقشه عمومی نمایش داده می‌شود. وضعیت را از «گزارش‌های من» پیگیری کن.
          </p>

          {imageWarning ? (
            <div className="mt-4">
              <Alert variant="warning">{imageWarning}</Alert>
            </div>
          ) : null}

          <div className="mt-5 rounded-2xl border border-line/70 bg-surface-2/40 p-4 text-right">
            <p className="text-[12px] font-bold">{created.title}</p>
            <p className="mt-1 text-[11px] text-muted">
              {created.menu} · {selectedProvince?.name}، {created.city.name}
            </p>
            <span className="mt-2 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              در انتظار بررسی
            </span>
          </div>

          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Link href="/app/reports" className="rounded-2xl bg-brand px-4 py-3 text-sm font-bold text-white dark:text-[#06120f]">
              گزارش‌های من
            </Link>
            <Link href="/app" className="rounded-2xl border border-line px-4 py-3 text-sm font-semibold text-ink">
              بازگشت به نذری‌ها
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page max-w-5xl pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">ثبت نذری جدید</h1>
          <p className="mt-1 text-[12px] text-muted">اطلاعات را مرحله‌به‌مرحله وارد کن؛ همه گزارش‌ها بررسی می‌شوند.</p>
        </div>
        <Link href="/app" className="text-xs font-medium text-muted hover:text-ink">
          انصراف و بازگشت
        </Link>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[240px_1fr] lg:items-start">
        <aside className="card hidden p-4 lg:sticky lg:top-[92px] lg:block">
          <p className="mb-3 text-[11px] font-bold text-muted">مراحل ثبت</p>
          <ol className="space-y-1">
            {steps.map((label, index) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => {
                    if (index < step) setStep(index);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-right text-[11px] font-medium transition",
                    index === step ? "bg-brand/10 text-brand" : index < step ? "text-ink" : "text-muted/60",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-5 w-5 shrink-0 place-items-center rounded-md text-[9px] font-bold",
                      index < step ? "bg-brand text-white dark:text-[#06120f]" : index === step ? "bg-brand/15 text-brand" : "bg-surface-2 text-muted",
                    )}
                  >
                    {index < step ? <Check className="h-3 w-3" /> : index + 1}
                  </span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-4 rounded-xl bg-surface-2/50 p-3 text-[10px] leading-5 text-muted">
            <ShieldCheck className="mb-1 h-3.5 w-3.5 text-brand" />
            فقط گزارش‌های تأییدشده روی نقشه عمومی دیده می‌شوند. مالکیت محل به‌صورت خودکار تأیید نمی‌شود.
          </div>
        </aside>

        <div className="card overflow-hidden">
          <div className="flex items-center gap-1.5 border-b border-line/70 px-5 py-3">
            {steps.map((label, index) => (
              <span key={label} className={cn("h-1.5 flex-1 rounded-full", index <= step ? "bg-brand" : "bg-line")} />
            ))}
            <span className="mr-2 text-[10px] font-bold text-muted">
              {step + 1}/{steps.length}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            {step === 0 ? (
              <div>
                <h2 className="text-base font-extrabold">چه نوع محلی است؟</h2>
                <p className="mt-1 text-[12px] text-muted">نوع و وضعیت مالکیت را انتخاب کن؛ بعداً توسط تیم بررسی می‌شود.</p>

                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(Object.entries(REPORT_TYPE_LABELS) as [keyof typeof REPORT_TYPE_LABELS, string][]).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => update("report_type", value)}
                      className={cn(
                        "rounded-2xl border p-4 text-center transition",
                        values.report_type === value ? "border-brand bg-brand/5" : "border-line bg-surface hover:border-brand/25",
                      )}
                    >
                      <span className="text-xl">{value === "nazri" ? "🍲" : value === "mokeb" ? "🏕️" : value === "salavati" ? "🫖" : "📍"}</span>
                      <p className="mt-2 text-[11px] font-bold">{label}</p>
                    </button>
                  ))}
                </div>

                <h3 className="mt-7 text-sm font-bold">این محل متعلق به کیست؟</h3>
                <div className="mt-3 space-y-2">
                  {(Object.entries(OWNERSHIP_LABELS) as [keyof typeof OWNERSHIP_LABELS, string][]).map(([value, label]) => (
                    <label
                      key={value}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-[12px] transition",
                        values.ownership === value ? "border-brand bg-brand/5" : "border-line hover:border-brand/20",
                      )}
                    >
                      <input
                        type="radio"
                        name="ownership"
                        checked={values.ownership === value}
                        onChange={() => update("ownership", value)}
                        className="h-4 w-4 accent-[rgb(var(--brand))]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <p className="mt-3 text-[10px] leading-5 text-muted">
                  حتی اگر مالک محل باشی، گزارش به‌صورت خودکار منتشر نمی‌شود و باید بررسی شود.
                </p>
              </div>
            ) : null}

            {step === 1 ? (
              <div>
                <h2 className="text-base font-extrabold">چه چیزی پخش می‌شود؟</h2>
                <p className="mt-1 text-[12px] text-muted">یک عنوان واضح و نوع پذیرایی را مشخص کن.</p>

                <div className="mt-5 grid gap-4">
                  <Field label="عنوان محل" required error={errors.title} hint="مثلاً: نذری حضرت ابوالفضل">
                    <Input
                      value={values.title}
                      onChange={(event) => update("title", event.target.value)}
                      maxLength={120}
                      placeholder="نامی که روی نقشه دیده می‌شود"
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="نوع غذا یا پذیرایی" required error={errors.menu} hint="مثلاً: عدس‌پلو و ماست">
                      <Input value={values.menu} onChange={(event) => update("menu", event.target.value)} maxLength={160} placeholder="منوی امروز" />
                    </Field>
                    <Field label="دسته غذا" required>
                      <Select
                        value={values.food_category}
                        onChange={(event) => update("food_category", event.target.value as typeof values.food_category)}
                      >
                        {Object.entries(FOOD_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>

                  <Field label="توضیحات (اختیاری)" error={errors.description} hint={`${faNum(values.description.length)} از ۱۰۰۰ کاراکتر`}>
                    <Textarea
                      value={values.description}
                      onChange={(event) => update("description", event.target.value.slice(0, 1000))}
                      placeholder="جزئیاتی مثل ظرفیت، نوع توزیع یا نکات مهم"
                      rows={4}
                    />
                  </Field>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div>
                <h2 className="text-base font-extrabold">کجاست؟</h2>
                <p className="mt-1 text-[12px] text-muted">استان و شهر را انتخاب کن و نقطه دقیق را روی نقشه بگذار.</p>

                <div className="mt-5 grid gap-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="استان" required error={errors.province_id}>
                      <Select
                        value={values.province_id}
                        onChange={(event) => {
                          update("province_id", event.target.value);
                          update("city_id", "");
                        }}
                      >
                        <option value="">انتخاب استان</option>
                        {provinces?.map((province) => (
                          <option key={province.id} value={province.id}>
                            {province.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="شهر" required error={errors.city_id}>
                      <Select
                        value={values.city_id}
                        onChange={(event) => update("city_id", event.target.value)}
                        disabled={!values.province_id}
                      >
                        <option value="">انتخاب شهر</option>
                        {cities?.map((city) => (
                          <option key={city.id} value={city.id}>
                            {city.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>

                  <Field label="آدرس" required error={errors.address}>
                    <Input
                      value={values.address}
                      onChange={(event) => update("address", event.target.value)}
                      maxLength={255}
                      placeholder="خیابان، کوچه، نشانه‌های محلی"
                    />
                  </Field>

                  <Field label="نقطه روی نقشه" required error={errors.location} hint="روی نقشه بزن یا از دکمه موقعیت استفاده کن">
                    <div className="overflow-hidden rounded-2xl border border-line">
                      <div className="flex items-center justify-between border-b border-line/70 bg-surface-2/40 px-3 py-2">
                        <span className="text-[10px] font-medium text-muted">
                          {values.latitude !== null && values.longitude !== null
                            ? `${values.latitude.toFixed(5)} , ${values.longitude.toFixed(5)}`
                            : "نقطه‌ای انتخاب نشده"}
                        </span>
                        <button type="button" onClick={locate} className="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-[10px] font-bold text-brand">
                          <LocateFixed className="h-3 w-3" />
                          موقعیت من
                        </button>
                      </div>
                      <div className="h-64">
                        <NazriMap
                          points={[]}
                          lat={mapCenter.lat}
                          lng={mapCenter.lng}
                          zoom={13}
                          picked={values.latitude !== null && values.longitude !== null ? { lat: values.latitude, lng: values.longitude } : null}
                          onMapClick={(lat, lng) => {
                            update("latitude", Number(lat.toFixed(7)));
                            update("longitude", Number(lng.toFixed(7)));
                            setMapCenter({ lat, lng });
                          }}
                        />
                      </div>
                    </div>
                  </Field>

                  {geoMessage ? <Alert variant="warning">{geoMessage}</Alert> : null}
                  <p className="text-[10px] leading-5 text-muted">
                    موقعیت دقیق فقط برای همین گزارش ذخیره می‌شود. بدون اجازه GPS، انتخاب دستی روی نقشه کافی است.
                  </p>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div>
                <h2 className="text-base font-extrabold">چه زمانی فعال است؟</h2>
                <p className="mt-1 text-[12px] text-muted">بازه دقیق شروع و پایان توزیع را وارد کن تا فقط در همان بازه نمایش داده شود.</p>

                <div className="mt-5 grid gap-5">
                  <div className="rounded-2xl border border-line/70 p-4">
                    <p className="mb-3 flex items-center gap-1.5 text-[11px] font-bold">
                      <Clock3 className="h-3.5 w-3.5 text-brand" />
                      شروع فعالیت
                    </p>
                    <div className="grid gap-2 sm:grid-cols-[1fr_140px]">
                      <JalaliDateInput value={values.startDate} onChange={(iso) => update("startDate", iso)} />
                      <input
                        type="time"
                        value={values.startTime}
                        onChange={(event) => update("startTime", event.target.value)}
                        className="input-base h-12"
                        aria-label="ساعت شروع"
                      />
                    </div>
                    {errors.starts_at ? <p className="mt-2 text-[11px] text-danger">{errors.starts_at}</p> : null}
                  </div>

                  <div className="rounded-2xl border border-line/70 p-4">
                    <p className="mb-3 flex items-center gap-1.5 text-[11px] font-bold">
                      <Clock3 className="h-3.5 w-3.5 text-accent" />
                      پایان فعالیت
                    </p>
                    <div className="grid gap-2 sm:grid-cols-[1fr_140px]">
                      <JalaliDateInput value={values.endDate} onChange={(iso) => update("endDate", iso)} />
                      <input
                        type="time"
                        value={values.endTime}
                        onChange={(event) => update("endTime", event.target.value)}
                        className="input-base h-12"
                        aria-label="ساعت پایان"
                      />
                    </div>
                    {errors.ends_at ? <p className="mt-2 text-[11px] text-danger">{errors.ends_at}</p> : null}
                  </div>

                  <Alert variant="info">
                    گزارش‌های منقضی از نقشه عمومی حذف می‌شوند اما در تاریخچه سرور می‌مانند. برای تمدید، گزارش جدید ثبت کن.
                  </Alert>
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div>
                <h2 className="text-base font-extrabold">تصویر و تأیید نهایی</h2>
                <p className="mt-1 text-[12px] text-muted">تصویر اختیاری است؛ اگر تصویر واضحی داری، اضافه کن (حداکثر ۳ تصویر).</p>

                <div className="mt-5 grid gap-2 sm:grid-cols-3">
                  {previews.map((url, index) => (
                    <div key={url} className="group relative overflow-hidden rounded-2xl border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={`تصویر ${index + 1}`} className="aspect-square w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((previous) => previous.filter((_, position) => position !== index))}
                        className="absolute left-2 top-2 grid h-7 w-7 place-items-center rounded-lg bg-black/55 text-white backdrop-blur"
                        aria-label="حذف تصویر"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {images.length < 3 ? (
                    <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface-2/30 text-muted transition hover:border-brand/40">
                      <ImagePlus className="h-6 w-6" />
                      <span className="text-[10px] font-medium">افزودن تصویر</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => pickImages(event.target.files)} />
                    </label>
                  ) : null}
                </div>
                <p className="mt-2 text-[10px] text-muted">JPG، PNG یا WEBP · حداکثر ۵ مگابایت هر تصویر · بدون اطلاعات حساس</p>

                <div className="mt-6 rounded-2xl border border-line/70 bg-surface-2/30 p-4">
                  <p className="text-[11px] font-bold text-muted">خلاصه گزارش</p>
                  <dl className="mt-3 space-y-2 text-[11px]">
                    {[
                      ["نوع", REPORT_TYPE_LABELS[values.report_type as keyof typeof REPORT_TYPE_LABELS]],
                      ["عنوان", values.title || "—"],
                      ["غذا", `${values.menu || "—"} · ${FOOD_LABELS[values.food_category as keyof typeof FOOD_LABELS]}`],
                      ["شهر", `${selectedProvince?.name ?? "—"}، ${cities?.find((city) => String(city.id) === String(values.city_id))?.name ?? "—"}`],
                      ["زمان", `${values.startDate} ${values.startTime} تا ${values.endDate} ${values.endTime}`],
                    ].map(([key, value]) => (
                      <div key={key} className="flex items-start justify-between gap-4 border-b border-line/50 pb-2 last:border-0 last:pb-0">
                        <dt className="shrink-0 text-muted">{key}</dt>
                        <dd className="text-left font-medium">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="mt-4">
                  <FormError message={formError} />
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-5 text-muted">
                  <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  با ارسال، تأیید می‌کنی اطلاعات صحیح است و مسئولیت صحت گزارش با توست. گزارش‌های ساختگی رد می‌شوند.
                </p>
              </div>
            ) : null}

            {step !== 4 && formError ? (
              <div className="mt-4">
                <FormError message={formError} />
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-2">
              {step > 0 ? (
                <Button variant="outline" onClick={previousStep} disabled={submitting}>
                  <ArrowRight className="h-4 w-4" />
                  قبلی
                </Button>
              ) : null}
              {step < 4 ? (
                <Button onClick={nextStep} className="flex-1 sm:flex-none sm:min-w-40">
                  ادامه
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={submit} loading={submitting} className="flex-1 sm:flex-none sm:min-w-40">
                  <Check className="h-4 w-4" />
                  ارسال برای بررسی
                </Button>
              )}
              {step === 4 ? (
                <span className="flex items-center gap-1 text-[10px] text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                  ارسال امن
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
