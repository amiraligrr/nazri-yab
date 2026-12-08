"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, MapPin, Phone, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { ApiError, getUserToken, setUserToken, api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { City, Province, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { CreatorSignature } from "@/components/shared/creator-signature";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";

const steps = ["خوش آمدی", "شهرت", "درباره تو", "شماره و قوانین"];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [existing, setExisting] = useState(false);

  const { data: provinces } = useApi<Province[]>("/provinces", { auth: "none" });
  const [provinceId, setProvinceId] = useState<number | null>(null);
  const [provinceQuery, setProvinceQuery] = useState("");
  const { data: cities } = useApi<City[]>(provinceId ? `/cities?province_id=${provinceId}` : null, { auth: "none" });

  const [cityId, setCityId] = useState<number | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setExisting(Boolean(getUserToken()));
  }, []);

  const filteredProvinces = useMemo(() => {
    const query = provinceQuery.trim();
    if (!query) return provinces ?? [];
    return (provinces ?? []).filter((province) => province.name.includes(query));
  }, [provinces, provinceQuery]);

  const selectedProvince = provinces?.find((province) => province.id === provinceId);
  const selectedCity = cities?.find((city) => city.id === cityId);

  function validateStep(current: number): boolean {
    const next: Record<string, string> = {};

    if (current === 1) {
      if (!provinceId) next.province_id = "استان را انتخاب کنید.";
      if (!cityId) next.city_id = "شهر را انتخاب کنید.";
    }

    if (current === 2) {
      if (firstName.trim().length < 2) next.first_name = "نام را کامل وارد کنید.";
      if (lastName.trim().length < 2) next.last_name = "نام خانوادگی را کامل وارد کنید.";
      const numericAge = Number(age);
      if (!age || Number.isNaN(numericAge) || numericAge < 10 || numericAge > 100) {
        next.age = "سن باید بین ۱۰ تا ۱۰۰ باشد.";
      }
    }

    if (current === 3) {
      const normalized = phone.replace(/[^0-9]/g, "").replace(/^(?:0098|98)/, "0");
      if (!/^09[0-9]{9}$/.test(normalized)) next.phone = "شماره موبایل معتبر نیست. قالب: 09XXXXXXXXX";
      if (!terms) next.terms = "پذیرش قوانین الزامی است.";
      if (!privacy) next.privacy = "پذیرش سیاست حریم خصوصی الزامی است.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (!validateStep(step)) return;
    setStep((value) => Math.min(steps.length - 1, value + 1));
  }

  function goBack() {
    setErrors({});
    setStep((value) => Math.max(0, value - 1));
  }

  async function submit() {
    if (!validateStep(3)) return;
    setLoading(true);
    setFormError(null);

    try {
      const result = await api<{ user: User; token: string }>("/auth/register", {
        method: "POST",
        auth: "none",
        body: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          age: Number(age),
          phone,
          province_id: provinceId,
          city_id: cityId,
          terms_accepted: terms,
          privacy_accepted: privacy,
          platform: "web",
          device_label: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 100) : "web",
        },
      });

      setUserToken(result.token);
      window.dispatchEvent(new CustomEvent("nazri:auth"));
      router.push("/app");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields ?? {});
        setFormError(error.message);
      } else {
        setFormError("ثبت‌نام انجام نشد. دوباره تلاش کنید.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (existing) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 py-16 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-brand">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-xl font-extrabold">شما در نذری‌یاب وارد شده‌اید</h1>
        <p className="mt-2 text-sm leading-7 text-muted">برای مشاهده نذری‌ها یا ثبت گزارش جدید به صفحه اصلی بروید.</p>
        <div className="mt-6 flex gap-2">
          <Link href="/app" className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white dark:text-[#06120f]">
            صفحه اصلی
          </Link>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem("nazri-token");
              setExisting(false);
            }}
            className="rounded-xl border border-line px-5 py-2.5 text-sm font-semibold text-muted"
          >
            ساخت حساب جدید
          </button>
        </div>
        <CreatorSignature className="mt-12 w-full" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-hero-glow">
      <div className="pattern-grid pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative mx-auto flex min-h-screen max-w-2xl flex-col px-5 py-8 sm:px-8">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="نذری‌یاب">
            <Logo />
          </Link>
          <Link href="/app" className="text-xs font-medium text-muted hover:text-ink">
            فعلاً رد کن
          </Link>
        </div>

        <div className="mx-auto mt-8 w-full max-w-lg flex-1">
          <div className="mb-6 flex items-center gap-1.5">
            {steps.map((label, index) => (
              <div key={label} className="flex flex-1 flex-col gap-1.5">
                <span
                  className={cn(
                    "h-1.5 rounded-full transition",
                    index <= step ? "bg-brand" : "bg-line",
                  )}
                />
                <span className={cn("text-[9px]", index === step ? "font-bold text-brand" : "text-muted/70")}>{label}</span>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            {step === 0 ? (
              <div className="relative p-6 sm:p-8">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-[10px] font-bold text-accent">
                  <Sparkles className="h-3 w-3" />
                  اولین قدم
                </span>
                <h1 className="mt-4 text-2xl font-extrabold leading-[1.5]">
                  خوش آمدی به نذری‌یاب
                  <br />
                  <span className="text-brand">نذری نزدیک تو، با کمک مردم</span>
                </h1>
                <p className="mt-3 text-[13px] leading-7 text-muted">
                  برای اینکه بتوانی نذری ثبت کنی و گزارش‌هایت را پیگیری کنی، پروفایل کوتاهی می‌سازیم. ورود با رمز عبور
                  یا پیامک نیست؛ یک نشست امن روی این دستگاه نگه داشته می‌شود.
                </p>

                <div className="mt-6 space-y-2.5">
                  {[
                    ["۱", "استان و شهرت را انتخاب کن", "جستجو حتی بدون GPS کار می‌کند."],
                    ["۲", "پروفایل کوتاه بساز", "نام، سن و شماره موبایل برای ارتباطات."],
                    ["۳", "قوانین را بپذیر", "و بعد، نذری‌ها در دسترس تو هستند."],
                  ].map(([number, title, description]) => (
                    <div key={number} className="flex items-start gap-3 rounded-2xl border border-line/60 bg-surface-2/30 p-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand/10 text-[11px] font-bold text-brand">
                        {number}
                      </span>
                      <div>
                        <p className="text-[12px] font-bold">{title}</p>
                        <p className="mt-0.5 text-[11px] text-muted">{description}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6">
                  <Alert variant="warning">
                    تأیید پیامکی فعال نیست؛ شماره موبایل «تأییدشده» محسوب نمی‌شود و در صورت از دست رفتن نشست، بازیابی
                    خودکار حساب ممکن نیست.
                  </Alert>
                </div>

                <Button className="mt-6 w-full" size="lg" onClick={goNext}>
                  شروع کنیم
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="p-6 sm:p-8">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                  <MapPin className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold">کجا هستی؟</h2>
                <p className="mt-1 text-[12px] leading-6 text-muted">
                  استان و شهر محل زندگی یا جستجوی معمولت را انتخاب کن. بعداً هم قابل تغییر است.
                </p>

                <div className="mt-5 grid gap-4">
                  <Field label="استان" required error={errors.province_id}>
                    <Input
                      placeholder="جستجوی استان…"
                      value={provinceQuery}
                      onChange={(event) => setProvinceQuery(event.target.value)}
                      className="mb-2 h-10 text-xs"
                    />
                    <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto rounded-2xl border border-line/70 bg-surface-2/30 p-2 sm:grid-cols-3">
                      {filteredProvinces.map((province) => (
                        <button
                          key={province.id}
                          type="button"
                          onClick={() => {
                            setProvinceId(province.id);
                            setCityId(null);
                          }}
                          className={cn(
                            "rounded-xl px-2 py-2 text-[11px] font-medium transition",
                            provinceId === province.id
                              ? "bg-brand text-white dark:text-[#06120f]"
                              : "bg-surface text-ink hover:bg-brand/5",
                          )}
                        >
                          {province.name}
                        </button>
                      ))}
                      {filteredProvinces.length === 0 ? (
                        <p className="col-span-full p-3 text-center text-[11px] text-muted">استانی پیدا نشد.</p>
                      ) : null}
                    </div>
                  </Field>

                  {provinceId ? (
                    <Field label="شهر" required error={errors.city_id} hint={cities ? `${cities.length} شهر` : "در حال دریافت…"}>
                      <div className="grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto rounded-2xl border border-line/70 bg-surface-2/30 p-2 sm:grid-cols-3">
                        {cities?.map((city) => (
                          <button
                            key={city.id}
                            type="button"
                            onClick={() => setCityId(city.id)}
                            className={cn(
                              "rounded-xl px-2 py-2 text-[11px] font-medium transition",
                              cityId === city.id ? "bg-brand text-white dark:text-[#06120f]" : "bg-surface text-ink hover:bg-brand/5",
                            )}
                          >
                            {city.name}
                          </button>
                        ))}
                      </div>
                    </Field>
                  ) : null}
                </div>

                <div className="mt-6 flex gap-2">
                  <Button variant="outline" onClick={goBack} className="flex-1">
                    <ArrowRight className="h-4 w-4" />
                    قبلی
                  </Button>
                  <Button onClick={goNext} className="flex-[2]">
                    ادامه
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="p-6 sm:p-8">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                  <UserRound className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold">یک آشنایی کوتاه</h2>
                <p className="mt-1 text-[12px] leading-6 text-muted">این اطلاعات فقط برای پروفایل تو و ارتباطات احتمالی استفاده می‌شود.</p>

                <div className="mt-5 grid gap-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="نام" required error={errors.first_name}>
                      <Input value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="مثلاً امیرعلی" autoComplete="given-name" />
                    </Field>
                    <Field label="نام خانوادگی" required error={errors.last_name}>
                      <Input value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="مثلاً رستمی" autoComplete="family-name" />
                    </Field>
                  </div>
                  <Field label="سن" required error={errors.age} hint="بین ۱۰ تا ۱۰۰ سال">
                    <Input
                      value={age}
                      onChange={(event) => setAge(event.target.value.replace(/[^0-9]/g, ""))}
                      inputMode="numeric"
                      placeholder="۲۵"
                      maxLength={3}
                    />
                  </Field>
                </div>

                <div className="mt-6 flex gap-2">
                  <Button variant="outline" onClick={goBack} className="flex-1">
                    <ArrowRight className="h-4 w-4" />
                    قبلی
                  </Button>
                  <Button onClick={goNext} className="flex-[2]">
                    ادامه
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="p-6 sm:p-8">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                  <Phone className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold">شماره موبایل و قوانین</h2>
                <p className="mt-1 text-[12px] leading-6 text-muted">
                  شماره فقط از نظر قالب بررسی می‌شود. تأیید پیامکی فعال نیست؛ عبارت «تأییدشده» برای شماره نمایش داده
                  نمی‌شود.
                </p>

                <div className="mt-5 grid gap-4">
                  <Field label="شماره موبایل" required error={errors.phone}>
                    <Input
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="09123456789"
                      inputMode="tel"
                      dir="ltr"
                      className="text-left"
                      autoComplete="tel"
                    />
                  </Field>

                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-line/70 bg-surface-2/30 p-3.5 text-[11px] leading-6">
                      <input
                        type="checkbox"
                        checked={terms}
                        onChange={(event) => setTerms(event.target.checked)}
                        className="mt-1 h-4 w-4 accent-[rgb(var(--brand))]"
                      />
                      <span>
                        <Link href="/terms" target="_blank" className="font-bold text-brand underline-offset-4 hover:underline">
                          قوانین و شرایط استفاده
                        </Link>{" "}
                        را خوانده‌ام و می‌پذیرم.
                        {errors.terms ? <span className="mt-1 block text-[10px] text-danger">{errors.terms}</span> : null}
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-line/70 bg-surface-2/30 p-3.5 text-[11px] leading-6">
                      <input
                        type="checkbox"
                        checked={privacy}
                        onChange={(event) => setPrivacy(event.target.checked)}
                        className="mt-1 h-4 w-4 accent-[rgb(var(--brand))]"
                      />
                      <span>
                        <Link href="/privacy" target="_blank" className="font-bold text-brand underline-offset-4 hover:underline">
                          سیاست حریم خصوصی
                        </Link>{" "}
                        را می‌پذیرم.
                        {errors.privacy ? <span className="mt-1 block text-[10px] text-danger">{errors.privacy}</span> : null}
                      </span>
                    </label>
                  </div>

                  <Alert variant="info" title="خلاصه انتخاب‌ها">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {selectedProvince?.name}، {selectedCity?.name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <UserRound className="h-3.5 w-3.5" />
                        {firstName} {lastName} · {age} سال
                      </span>
                    </span>
                  </Alert>

                  <FormError message={formError} />

                  <div className="flex gap-2">
                    <Button variant="outline" onClick={goBack} className="flex-1" disabled={loading}>
                      <ArrowRight className="h-4 w-4" />
                      قبلی
                    </Button>
                    <Button onClick={submit} loading={loading} className="flex-[2]">
                      <Check className="h-4 w-4" />
                      ساخت پروفایل
                    </Button>
                  </div>

                  <p className="flex items-start gap-1.5 text-[10px] leading-5 text-muted">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                    نشست تو با توکن امن ذخیره می‌شود. اگر مرورگر را پاک کنی یا نشست منقضی شود، بازیابی خودکار حساب ممکن
                    نیست؛ برای پیگیری با پشتیبانی تماس بگیر.
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          <CreatorSignature className="mt-8" compact />
        </div>
      </div>
    </div>
  );
}
