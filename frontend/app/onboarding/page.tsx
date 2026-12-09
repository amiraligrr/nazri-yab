"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  LockKeyhole,
  MapPin,
  MapPinned,
  SearchX,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { ApiError, api, getUserToken, setUserToken } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { City, Province, User } from "@/lib/types";
import { cn, faNum } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { CreatorSignature } from "@/components/shared/creator-signature";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";

const slides = [
  {
    eyebrow: "نذری‌یاب",
    title: "نذری نزدیک تو،\nبا کمک مردم",
    description:
      "محل‌های توزیع نذری، موکب‌ها و ایستگاه‌های صلواتی اطرافت را روی نقشه ببین؛ با فاصله، نوع غذا و ساعت فعالیت.",
    icon: MapPinned,
    tone: "brand",
  },
  {
    eyebrow: "مردمی و بررسی‌شده",
    title: "هر گزارش،\nیک سفره تازه",
    description:
      "اگر نذری‌ای می‌شناسی که روی نقشه نیست، ثبتش کن. تیم نذری‌یاب گزارش‌ها را بررسی می‌کند تا اطلاعات اشتباه پخش نشود.",
    icon: Users,
    tone: "accent",
  },
  {
    eyebrow: "ساده و امن",
    title: "بدون رمز،\nبدون پیامک",
    description:
      "ورود با رمز یا کد پیامکی نداریم. یک نشست امن روی دستگاهت ساخته می‌شود و شماره موبایل فقط برای ارتباطات احتمالی ذخیره می‌شود.",
    icon: LockKeyhole,
    tone: "brand",
  },
];

const registrationSteps = ["شهر تو", "مشخصات", "شماره موبایل", "تأیید نهایی"];

interface SlideArtProps {
  index: number;
}

function SlideArt({ index }: SlideArtProps) {
  if (index === 0) {
    return (
      <div className="relative mx-auto w-full max-w-md">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2.5rem] border border-line/80 bg-gradient-to-br from-[#dcebe4] via-[#f3edde] to-[#eadfc5] shadow-lift">
          <div className="pattern-grid absolute inset-0 opacity-70" />
          <div className="absolute right-[18%] top-[22%] grid h-11 w-11 place-items-center rounded-2xl bg-white text-lg shadow-lg">🍲</div>
          <div className="absolute left-[22%] top-[40%] grid h-11 w-11 place-items-center rounded-2xl bg-white text-lg shadow-lg">🫖</div>
          <div className="absolute bottom-[18%] right-[38%] grid h-11 w-11 place-items-center rounded-2xl bg-white text-lg shadow-lg">🍮</div>
          <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/60 bg-white/90 p-3 shadow-lg backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/10 text-sm">🍛</span>
              <div className="flex-1">
                <p className="text-[11px] font-bold text-[#18211e]">نذری حضرت ابوالفضل</p>
                <p className="mt-0.5 text-[9px] text-[#707068]">عدس‌پلو · ۱.۲ کیلومتر · تا ۲۱:۰۰</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-1 text-[8px] font-bold text-emerald-700">فعال</span>
            </div>
          </div>
        </div>
        <div className="absolute -left-4 top-8 rounded-2xl border border-line/70 bg-surface/90 px-3 py-2 text-[9px] font-medium text-muted shadow-soft backdrop-blur">
          <BadgeCheck className="mb-1 h-3.5 w-3.5 text-brand" />
          تأیید تیم نذری‌یاب
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="relative mx-auto w-full max-w-md">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2.5rem] border border-line/80 bg-gradient-to-br from-[#f5ead6] via-[#f8f2e7] to-[#dfeee7] shadow-lift">
          <div className="absolute inset-0 bg-hero-glow opacity-70" />
          <div className="absolute inset-x-6 top-8 space-y-3">
            {[
              ["نذری فاطمیه", "قیمه نثار", "تأیید شد", "bg-emerald-100 text-emerald-700"],
              ["موکب امام رضا", "حلیم", "در صف بررسی", "bg-amber-100 text-amber-700"],
              ["ایستگاه صلواتی", "چای و خرما", "تأیید شد", "bg-emerald-100 text-emerald-700"],
            ].map(([title, menu, status, tone]) => (
              <div key={title} className="flex items-center gap-2.5 rounded-2xl border border-white/70 bg-white/85 p-2.5 shadow-sm backdrop-blur">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/10 text-sm">🍲</span>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-[#18211e]">{title}</p>
                  <p className="mt-0.5 text-[8px] text-[#707068]">{menu}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-[8px] font-bold ${tone}`}>{status}</span>
              </div>
            ))}
          </div>
          <div className="absolute -bottom-3 right-5 left-5 rounded-2xl border border-white/70 bg-white/90 px-3 py-2 text-center text-[9px] font-medium text-[#707068] shadow-lg backdrop-blur">
            همه گزارش‌ها قبل از انتشار بررسی می‌شوند.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2.5rem] border border-line/80 bg-gradient-to-br from-[#0e3f3a] via-[#115e59] to-[#062724] p-6 text-white shadow-lift">
        <div className="pattern-grid absolute inset-0 opacity-10" />
        <div className="relative mx-auto mt-2 w-[180px] rounded-[1.8rem] border border-white/20 bg-white/10 p-2 backdrop-blur">
          <div className="rounded-[1.3rem] bg-[#faf6ee] p-4 text-[#18211e]">
            <span className="mx-auto grid h-10 w-10 place-items-center rounded-2xl bg-brand text-white">
              <LockKeyhole className="h-5 w-5" />
            </span>
            <p className="mt-3 text-center text-[10px] font-bold">نشست امن</p>
            <p className="mt-1 text-center text-[8px] leading-4 text-[#707068]">
              توکن تصادفی، هش‌شده در سرور
            </p>
            <div className="mt-3 space-y-1.5">
              <div className="h-1.5 rounded-full bg-brand/15" />
              <div className="h-1.5 w-4/5 rounded-full bg-brand/10" />
              <div className="h-1.5 w-2/3 rounded-full bg-brand/10" />
            </div>
            <div className="mt-3 rounded-lg bg-emerald-50 px-2 py-1.5 text-center text-[7px] font-semibold text-emerald-700">
              بدون رمز عبور · بدون OTP
            </div>
          </div>
        </div>
        <div className="absolute -left-2 bottom-6 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-[8px] text-white/85 backdrop-blur">
          <ShieldCheck className="mb-1 h-3 w-3 text-emerald-300" />
          قابل ابطال از «حساب من»
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"loading" | "intro" | "register" | "success">("loading");
  const [slide, setSlide] = useState(0);
  const [step, setStep] = useState(0);
  const [loggedIn, setLoggedIn] = useState(false);
  const [createdUser, setCreatedUser] = useState<User | null>(null);

  const { data: provinces } = useApi<Province[]>(mode === "register" ? "/provinces" : null, { auth: "none" });
  const [provinceQuery, setProvinceQuery] = useState("");
  const [provinceId, setProvinceId] = useState<number | null>(null);
  const [cityId, setCityId] = useState<number | null>(null);
  const { data: cities } = useApi<City[]>(provinceId && mode === "register" ? `/cities?province_id=${provinceId}` : null, {
    auth: "none",
  });

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = getUserToken();
    setLoggedIn(Boolean(token));
    if (token) {
      setMode("register");
      return;
    }
    let seen = false;
    try {
      seen = localStorage.getItem("nazri-intro-seen") === "1";
    } catch {
      seen = false;
    }
    setMode(seen ? "register" : "intro");
  }, []);

  const filteredProvinces = useMemo(() => {
    const query = provinceQuery.trim();
    if (!query) return provinces ?? [];
    return (provinces ?? []).filter((province) => province.name.includes(query));
  }, [provinces, provinceQuery]);

  const selectedProvince = provinces?.find((province) => province.id === provinceId);
  const selectedCity = cities?.find((city) => city.id === cityId);

  function finishIntro() {
    try {
      localStorage.setItem("nazri-intro-seen", "1");
    } catch {
      // ignore
    }
    setMode("register");
    setStep(0);
  }

  function validate(current: number): boolean {
    const next: Record<string, string> = {};
    if (current === 0) {
      if (!provinceId) next.province_id = "استان را انتخاب کنید.";
      if (!cityId) next.city_id = "شهر را انتخاب کنید.";
    }
    if (current === 1) {
      if (firstName.trim().length < 2) next.first_name = "نام را کامل وارد کنید.";
      if (lastName.trim().length < 2) next.last_name = "نام خانوادگی را کامل وارد کنید.";
      const numericAge = Number(age);
      if (!age || Number.isNaN(numericAge) || numericAge < 10 || numericAge > 100) next.age = "سن باید بین ۱۰ تا ۱۰۰ باشد.";
    }
    if (current === 2) {
      const normalized = phone.replace(/[^0-9]/g, "").replace(/^(?:0098|98)/, "0");
      if (!/^09[0-9]{9}$/.test(normalized)) next.phone = "شماره موبایل معتبر نیست. قالب: 09XXXXXXXXX";
    }
    if (current === 3) {
      if (!terms) next.terms = "پذیرش قوانین الزامی است.";
      if (!privacy) next.privacy = "پذیرش سیاست حریم خصوصی الزامی است.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function nextStep() {
    if (!validate(step)) return;
    setStep((value) => Math.min(3, value + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function previous() {
    setErrors({});
    setStep((value) => Math.max(0, value - 1));
  }

  async function submit() {
    if (!validate(3)) return;
    setSubmitting(true);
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
      setCreatedUser(result.user);
      setLoggedIn(true);
      setMode("success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = error.fields ?? {};
        setErrors(fields);
        const stepForField: Record<string, number> = {
          province_id: 0, city_id: 0,
          first_name: 1, last_name: 1, age: 1,
          phone: 2,
          terms_accepted: 3, privacy_accepted: 3, terms: 3, privacy: 3,
        };
        const first = Object.keys(fields).find((key) => stepForField[key] !== undefined);
        if (first) setStep(stepForField[first]);
        setFormError(error.message);
      } else {
        setFormError("ثبت‌نام انجام نشد. دوباره تلاش کنید.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (mode === "loading") {
    return <div className="grid min-h-screen place-items-center bg-canvas text-sm text-muted">در حال آماده‌سازی…</div>;
  }

  if (loggedIn && mode !== "success") {
    return (
      <div className="relative grid min-h-screen place-items-center overflow-hidden bg-hero-glow px-5 py-12">
        <div className="pattern-grid absolute inset-0 opacity-30" />
        <div className="relative w-full max-w-md text-center">
          <Logo className="justify-center" />
          <div className="card mt-8 p-7">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <h1 className="mt-4 text-xl font-extrabold">تو قبلاً وارد شده‌ای</h1>
            <p className="mt-2 text-[12px] leading-7 text-muted">
              نشست فعلی این دستگاه معتبر است. اگر می‌خواهی پروفایل جدید بسازی، ابتدا از حساب خارج شو.
            </p>
            <div className="mt-5 grid gap-2">
              <Button onClick={() => router.push("/app")}>ورود به نذری‌یاب</Button>
              <Button
                variant="outline"
                onClick={() => {
                  localStorage.removeItem("nazri-token");
                  setLoggedIn(false);
                  setMode("intro");
                  setSlide(0);
                }}
              >
                ساخت حساب جدید
              </Button>
            </div>
          </div>
          <CreatorSignature className="mt-8" compact />
        </div>
      </div>
    );
  }

  if (mode === "success") {
    return (
      <div className="relative grid min-h-screen place-items-center overflow-hidden bg-hero-glow px-5 py-12">
        <div className="pattern-grid absolute inset-0 opacity-30" />
        <div className="absolute -top-20 right-1/4 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative w-full max-w-md">
          <div className="card overflow-hidden p-0">
            <div className="h-24 bg-gradient-to-l from-brand/20 via-brand/10 to-accent/20" />
            <div className="p-7 pt-0 text-center">
              <span className="-mt-8 mx-auto grid h-16 w-16 place-items-center rounded-3xl border-4 border-surface bg-emerald-500 text-white shadow-soft">
                <Check className="h-8 w-8" />
              </span>
              <h1 className="mt-4 text-2xl font-extrabold">
                {createdUser ? `${createdUser.first_name} جان، خوش آمدی` : "خوش آمدی"}
              </h1>
              <p className="mt-2 text-[12px] leading-7 text-muted">
                پروفایل تو ساخته شد. حالا می‌توانی نذری‌های نزدیکت را ببینی، گزارش ثبت کنی و وضعیت بررسی را دنبال کنی.
              </p>

              <div className="mt-4 rounded-2xl bg-surface-2/50 p-3 text-right text-[10px] leading-6 text-muted">
                <p className="flex items-center gap-1.5 font-bold text-ink">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                  دو نکته مهم
                </p>
                <p className="mt-1">
                  ۱) تأیید پیامکی فعال نیست؛ شماره موبایل «تأییدشده» محسوب نمی‌شود.
                </p>
                <p>۲) اگر نشست این دستگاه از بین برود، بازیابی خودکار حساب ممکن نیست.</p>
              </div>

              <div className="mt-5 grid gap-2">
                <Button size="lg" onClick={() => router.push("/app")}>
                  ورود به نذری‌یاب
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <Link href="/app/reports/new" className="rounded-2xl border border-line px-4 py-3 text-[12px] font-semibold text-ink">
                  ثبت اولین نذری
                </Link>
              </div>
            </div>
          </div>
          <CreatorSignature className="mt-8" compact />
        </div>
      </div>
    );
  }

  if (mode === "intro") {
    const current = slides[slide];
    const Icon = current.icon;
    const last = slide === slides.length - 1;

    return (
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-canvas">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-80" />
        <div className="pattern-grid pointer-events-none absolute inset-0 opacity-25" />

        <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
          <Logo />
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.setItem("nazri-intro-seen", "1");
              } catch {
                // ignore
              }
              setMode("register");
            }}
            className="rounded-xl px-3 py-2 text-[11px] font-medium text-muted transition hover:bg-surface-2 hover:text-ink"
          >
            رد کردن معرفی
          </button>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-6 sm:px-8">
          <div className="grid w-full items-center gap-8 lg:grid-cols-2 lg:gap-14">
            <div className="order-2 text-center lg:order-1 lg:text-right">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold",
                  current.tone === "accent" ? "bg-accent/15 text-accent" : "bg-brand/10 text-brand-strong dark:text-brand",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {current.eyebrow}
              </span>
              <h1 className="mt-4 whitespace-pre-line text-balance text-[clamp(1.9rem,4.5vw,3rem)] font-extrabold leading-[1.45]">
                {current.title}
              </h1>
              <p className="mx-auto mt-3 max-w-md text-balance text-[13px] leading-8 text-muted lg:mx-0">{current.description}</p>

              <div className="mt-6 flex items-center justify-center gap-1.5 lg:justify-start">
                {slides.map((item, index) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setSlide(index)}
                    aria-label={`اسلاید ${index + 1}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      index === slide ? "w-7 bg-brand" : "w-1.5 bg-line hover:bg-muted/40",
                    )}
                  />
                ))}
              </div>

              <div className="mt-7 flex items-center justify-center gap-2 lg:justify-start">
                {slide > 0 ? (
                  <Button variant="outline" onClick={() => setSlide((value) => value - 1)}>
                    <ArrowRight className="h-4 w-4" />
                    قبلی
                  </Button>
                ) : null}
                <Button onClick={last ? finishIntro : () => setSlide((value) => value + 1)} className="min-w-40">
                  {last ? "شروع ثبت‌نام" : "بعدی"}
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </div>

              <button
                type="button"
                onClick={() => setSlide((value) => Math.min(slides.length - 1, value + 1))}
                className="mt-3 inline-flex items-center gap-1 text-[10px] text-muted lg:hidden"
              >
                <ChevronLeft className="h-3 w-3" />
                اسلاید بعدی
              </button>
            </div>

            <div className="order-1 lg:order-2">
              <SlideArt index={slide} />
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[9px] text-muted">
            <span className="inline-flex items-center gap-1">
              <UtensilsCrossed className="h-3.5 w-3.5 text-brand" />
              نذری، موکب و ایستگاه صلواتی
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-brand" />
              بررسی انسانی گزارش‌ها
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPinned className="h-3.5 w-3.5 text-brand" />
              بدون نیاز به GPS
            </span>
          </div>
        </main>

        <div className="relative z-10 mx-auto w-full max-w-5xl px-5 pb-6 sm:px-8">
          <CreatorSignature compact />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-canvas">
      <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-60" />
      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("intro");
                setSlide(0);
              }}
              className="hidden rounded-xl px-3 py-2 text-[10px] font-medium text-muted transition hover:text-ink sm:block"
            >
              دیدن معرفی
            </button>
            <Link href="/app" className="text-[11px] font-medium text-muted hover:text-ink">
              فعلاً رد کن
            </Link>
          </div>
        </header>

        <div className="mt-6 grid flex-1 items-start gap-6 lg:grid-cols-[1fr_420px] lg:gap-10">
          <aside className="relative hidden overflow-hidden rounded-[2.5rem] border border-line/70 bg-gradient-to-br from-[#0e3f3a] via-[#115e59] to-[#062724] p-8 text-white lg:flex lg:flex-col">
            <div className="pattern-grid absolute inset-0 opacity-10" />
            <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />

            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                ثبت‌نام سریع، بدون رمز
              </span>
              <h2 className="mt-5 text-2xl font-extrabold leading-[1.6]">
                چند قدم تا
                <br />
                <span className="text-accent">نزدیک‌ترین نذری</span>
              </h2>
              <p className="mt-3 max-w-xs text-[12px] leading-7 text-white/70">
                پروفایل تو فقط برای ثبت گزارش و پیگیری وضعیت است. هیچ رمز عبوری ساخته نمی‌شود.
              </p>
            </div>

            <ol className="relative mt-8 space-y-2">
              {registrationSteps.map((label, index) => (
                <li
                  key={label}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition",
                    index === step
                      ? "border-white/25 bg-white/10"
                      : index < step
                        ? "border-white/10 bg-white/5"
                        : "border-white/5",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-xl text-[10px] font-bold",
                      index < step ? "bg-emerald-400 text-[#062724]" : index === step ? "bg-accent text-[#241a08]" : "bg-white/10 text-white/70",
                    )}
                  >
                    {index < step ? <Check className="h-3.5 w-3.5" /> : index + 1}
                  </span>
                  <div>
                    <p className={cn("text-[11px] font-bold", index <= step ? "text-white" : "text-white/50")}>{label}</p>
                    <p className="mt-0.5 text-[9px] text-white/45">
                      {["استان و شهر محل زندگی", "نام، نام خانوادگی و سن", "برای ارتباطات احتمالی", "قوانین و شروع"][index]}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="relative mt-auto space-y-2 pt-8">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-[9px] leading-5 text-white/60">
                <ShieldCheck className="mb-1 h-3.5 w-3.5 text-emerald-300" />
                نشست تو با توکن تصادفی و هش‌شده ذخیره می‌شود. امکان خروج از همه دستگاه‌ها وجود دارد.
              </div>
              <CreatorSignature className="border-white/15 text-white/50 [&_a]:text-white/75" compact />
            </div>
          </aside>

          <div className="w-full">
            <div className="mb-4 flex items-center gap-2 lg:hidden">
              {registrationSteps.map((label, index) => (
                <div key={label} className="flex flex-1 flex-col gap-1">
                  <span className={cn("h-1.5 rounded-full", index <= step ? "bg-brand" : "bg-line")} />
                  <span className={cn("text-[8px]", index === step ? "font-bold text-brand" : "text-muted/60")}>{label}</span>
                </div>
              ))}
            </div>

            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line/70 px-5 py-3">
                <div>
                  <p className="text-[10px] text-muted">ثبت‌نام در نذری‌یاب</p>
                  <p className="mt-0.5 text-[13px] font-extrabold">{registrationSteps[step]}</p>
                </div>
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[9px] font-bold text-muted">
                  {faNum(step + 1)} از {faNum(registrationSteps.length)}
                </span>
              </div>

              <div className="p-5 sm:p-6">
                {step === 0 ? (
                  <div className="animate-rise">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <h1 className="mt-4 text-lg font-extrabold">کجا زندگی می‌کنی؟</h1>
                    <p className="mt-1 text-[11px] leading-6 text-muted">
                      شهر انتخابی مبنای جستجوی توست؛ حتی بدون GPS. بعداً هم می‌توانی تغییرش دهی.
                    </p>

                    <div className="mt-5 space-y-4">
                      <Field label="استان" required error={errors.province_id}>
                        <Input
                          placeholder="جستجوی استان…"
                          value={provinceQuery}
                          onChange={(event) => setProvinceQuery(event.target.value)}
                          className="mb-2 h-10 text-xs"
                        />
                        <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto rounded-2xl border border-line/70 bg-surface-2/30 p-2 sm:grid-cols-3">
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
                                provinceId === province.id ? "bg-brand text-white dark:text-[#06120f]" : "bg-surface text-ink hover:bg-brand/5",
                              )}
                            >
                              {province.name}
                            </button>
                          ))}
                          {filteredProvinces.length === 0 ? (
                            <p className="col-span-full p-3 text-center text-[10px] text-muted">استانی پیدا نشد.</p>
                          ) : null}
                        </div>
                      </Field>

                      {provinceId ? (
                        <Field label="شهر" required error={errors.city_id} hint={cities ? `${cities.length} شهر` : "در حال دریافت…"}>
                          <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto rounded-2xl border border-line/70 bg-surface-2/30 p-2 sm:grid-cols-3">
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
                  </div>
                ) : null}

                {step === 1 ? (
                  <div className="animate-rise">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                      <UserRound className="h-5 w-5" />
                    </div>
                    <h1 className="mt-4 text-lg font-extrabold">یه آشنایی کوتاه</h1>
                    <p className="mt-1 text-[11px] leading-6 text-muted">این اطلاعات فقط در پروفایل تو دیده می‌شود و برای ارتباطات احتمالی استفاده می‌شود.</p>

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
                        <Input value={age} onChange={(event) => setAge(event.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" placeholder="۲۵" maxLength={3} />
                      </Field>
                    </div>

                    <div className="mt-4 rounded-2xl bg-surface-2/40 p-3 text-[10px] leading-6 text-muted">
                      <BadgeCheck className="mb-1 h-3.5 w-3.5 text-brand" />
                      نام نمایشی در گزارش‌ها به‌صورت عمومی نمایش داده نمی‌شود؛ فقط تیم بررسی آن را می‌بیند.
                    </div>
                  </div>
                ) : null}

                {step === 2 ? (
                  <div className="animate-rise">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                      <LockKeyhole className="h-5 w-5" />
                    </div>
                    <h1 className="mt-4 text-lg font-extrabold">شماره موبایل</h1>
                    <p className="mt-1 text-[11px] leading-6 text-muted">
                      شماره فقط از نظر قالب بررسی می‌شود. تأیید پیامکی فعلاً فعال نیست و عبارت «تأییدشده» برای شماره نمایش داده
                      نمی‌شود.
                    </p>

                    <div className="mt-5">
                      <Field label="شماره موبایل" required error={errors.phone} hint="برای ارتباطات احتمالی؛ هرگز به‌صورت عمومی نمایش داده نمی‌شود.">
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
                    </div>

                    <div className="mt-4">
                      <Alert variant="warning" title="یک نکته مهم">
                        چون تأیید مالکیت شماره انجام نمی‌شود، اگر نشست این دستگاه از بین برود، بازیابی خودکار حساب ممکن
                        نیست. برای پیگیری با پشتیبانی تماس بگیر.
                      </Alert>
                    </div>
                  </div>
                ) : null}

                {step === 3 ? (
                  <div className="animate-rise">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <h1 className="mt-4 text-lg font-extrabold">تأیید نهایی</h1>
                    <p className="mt-1 text-[11px] leading-6 text-muted">اطلاعات را بررسی کن و قوانین را بپذیر.</p>

                    <div className="mt-4 rounded-2xl border border-line/70 bg-surface-2/30 p-4">
                      <dl className="space-y-2 text-[11px]">
                        {[
                          ["شهر", `${selectedProvince?.name ?? "—"}، ${selectedCity?.name ?? "—"}`],
                          ["نام", `${firstName} ${lastName}`],
                          ["سن", age || "—"],
                          ["موبایل", phone || "—"],
                        ].map(([key, value]) => (
                          <div key={key} className="flex items-center justify-between gap-3 border-b border-line/50 pb-2 last:border-0 last:pb-0">
                            <dt className="text-muted">{key}</dt>
                            <dd className="text-left font-medium">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="mt-4 space-y-2">
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-line/70 bg-surface-2/30 p-3.5 text-[10px] leading-6">
                        <input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} className="mt-1 h-4 w-4 accent-[rgb(var(--brand))]" />
                        <span>
                          <Link href="/terms" target="_blank" className="font-bold text-brand underline-offset-4 hover:underline">قوانین و شرایط استفاده</Link>{" "}
                          را خوانده‌ام و می‌پذیرم.
                          {errors.terms ? <span className="mt-1 block text-[9px] text-danger">{errors.terms}</span> : null}
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-line/70 bg-surface-2/30 p-3.5 text-[10px] leading-6">
                        <input type="checkbox" checked={privacy} onChange={(event) => setPrivacy(event.target.checked)} className="mt-1 h-4 w-4 accent-[rgb(var(--brand))]" />
                        <span>
                          <Link href="/privacy" target="_blank" className="font-bold text-brand underline-offset-4 hover:underline">سیاست حریم خصوصی</Link>{" "}
                          را می‌پذیرم.
                          {errors.privacy ? <span className="mt-1 block text-[9px] text-danger">{errors.privacy}</span> : null}
                        </span>
                      </label>
                    </div>

                    <div className="mt-4">
                      <FormError message={formError} />
                    </div>
                  </div>
                ) : null}

                <div className="mt-6 flex flex-wrap gap-2">
                  {step > 0 ? (
                    <Button variant="outline" onClick={previous} disabled={submitting}>
                      <ArrowRight className="h-4 w-4" />
                      قبلی
                    </Button>
                  ) : (
                    <Button variant="ghost" onClick={() => setMode("intro")}>
                      معرفی
                    </Button>
                  )}
                  {step < 3 ? (
                    <Button onClick={nextStep} className="flex-1 sm:flex-none sm:min-w-36">
                      بعدی
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button onClick={submit} loading={submitting} className="flex-1 sm:flex-none sm:min-w-40">
                      <Check className="h-4 w-4" />
                      ساخت پروفایل
                    </Button>
                  )}
                </div>

                <p className="mt-4 flex items-start gap-1.5 text-[9px] leading-5 text-muted">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  با ساخت پروفایل، سنت را درست اعلام کرده‌ای و مسئولیت گزارش‌هایت را می‌پذیری. هیچ رمزی ساخته نمی‌شود.
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center lg:hidden">
              <CreatorSignature compact />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
