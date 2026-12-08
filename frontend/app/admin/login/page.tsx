"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { ApiError, api, getAdminToken, setAdminToken } from "@/lib/api";
import { Logo } from "@/components/shared/logo";
import { CreatorSignature } from "@/components/shared/creator-signature";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getAdminToken()) router.replace("/admin");
  }, [router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await api<{ token: string }>("/admin/auth/login", {
        method: "POST",
        auth: "none",
        body: { username: username.trim(), password },
      });
      setAdminToken(result.token);
      router.replace("/admin");
    } catch (exception) {
      setError(exception instanceof ApiError ? exception.message : "ورود انجام نشد.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#0b3a35] via-[#0d4a43] to-[#06211f] p-10 text-white lg:flex lg:flex-col">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-emerald-300/10 blur-3xl" />
        <div className="pattern-grid absolute inset-0 opacity-10" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5" />
            پنل مدیریت نذری‌یاب
          </span>
          <h1 className="mt-8 text-3xl font-extrabold leading-[1.5]">
            همه‌چیز زیر یک سقف،
            <br />
            <span className="text-accent">شفاف و قابل پیگیری</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-8 text-white/70">
            بررسی گزارش‌ها، مدیریت کاربران، نظارت مالی و فیلترینگ محتوا. تمام اقدامات حساس در Audit Log ثبت می‌شوند و
            تأیید پرداخت فقط با بررسی امضای مایکت انجام می‌شود.
          </p>

          <div className="mt-8 space-y-3">
            {[
              "ورود مستقل از حساب کاربران عادی",
              "نشست کوتاه‌مدت و قابل ابطال",
              "ثبت تمام اقدامات حساس",
              "هیچ اطلاعات محرمانه‌ای در پنل نمایش داده نمی‌شود",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-[11px] text-white/75">
                <span className="grid h-5 w-5 place-items-center rounded-md bg-white/10">
                  <Sparkles className="h-3 w-3 text-accent" />
                </span>
                {item}
              </div>
            ))}
          </div>
        </div>

        <CreatorSignature className="relative mt-auto border-white/15 text-white/55 [&_a]:text-white/80" />
      </div>

      <div className="relative flex flex-col justify-center bg-canvas px-5 py-10 sm:px-10">
        <div className="absolute left-4 top-4">
          <ThemeToggle />
        </div>
        <div className="mx-auto w-full max-w-sm">
          <div className="lg:hidden">
            <Logo />
          </div>

          <h2 className="mt-8 text-2xl font-extrabold lg:mt-0">ورود مدیر</h2>
          <p className="mt-2 text-[12px] leading-6 text-muted">
            این بخش فقط برای مدیران است. دسترسی کاربران عادی به این مسیر و APIهای مدیریتی وجود ندارد.
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-semibold">نام کاربری</span>
              <div className="relative">
                <UserRound className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="input-base h-12 pr-10"
                  autoComplete="username"
                  dir="ltr"
                  required
                  minLength={3}
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11px] font-semibold">رمز عبور</span>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input-base h-12 px-10"
                  autoComplete="current-password"
                  dir="ltr"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                  aria-label={showPassword ? "پنهان‌کردن رمز" : "نمایش رمز"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {error ? <Alert variant="error">{error}</Alert> : null}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              ورود به پنل
            </Button>
          </form>

          <div className="mt-5 rounded-2xl border border-line/70 bg-surface-2/40 p-3.5 text-[10px] leading-6 text-muted">
            پس از ۱۰ تلاش ناموفق، ورود موقتاً محدود می‌شود. اگر رمز را فراموش کرده‌اید، از طریق سرور و اسکریپت مدیریت
            حساب را بازنشانی کنید.
          </div>

          <p className="mt-8 text-center text-[10px] text-muted">
            <a href="/" className="font-semibold text-brand">
              بازگشت به سایت
            </a>
          </p>
        </div>

        <CreatorSignature compact className="mx-auto mt-10 w-full max-w-sm lg:hidden" />
      </div>
    </div>
  );
}
