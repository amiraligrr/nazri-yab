"use client";

import { ArrowUpLeft, Download, MapPin, QrCode, Smartphone, Sparkles } from "lucide-react";
import { useApi } from "@/lib/hooks";
import type { PublicSettings } from "@/lib/types";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export function DownloadSection() {
  const { data } = useApi<PublicSettings>("/settings", { auth: "none" });
  const androidUrl = data?.brand.android_url?.trim() || "";

  return (
    <section id="download" className="container-page py-20">
      <div className="relative overflow-hidden rounded-[2.5rem] border border-line/80 bg-gradient-to-br from-brand/95 via-brand-strong to-[#062825] px-6 py-12 text-white shadow-lift sm:px-10 lg:px-14">
        <div className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-emerald-300/10 blur-3xl" />
        <div className="pattern-grid absolute inset-0 opacity-10" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-semibold backdrop-blur">
              <Smartphone className="h-3.5 w-3.5" />
              اپلیکیشن اندروید
            </span>
            <h2 className="mt-4 text-balance text-2xl font-extrabold leading-[1.5] sm:text-3xl">
              نذری‌یاب را همراهت داشته باش
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-7 text-white/75">
              موقعیت نزدیک، اعلان نذری‌های تازه، ثبت گزارش با GPS و پشتیبانی از حمایت درون‌برنامه‌ای مایکت. نسخه وب هم
              کامل است؛ اما تجربه اپلیکیشن روان‌تر است.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {androidUrl ? (
                <ButtonLink href={androidUrl} external variant="accent" size="lg">
                  <Download className="h-4 w-4" />
                  دریافت از مایکت
                </ButtonLink>
              ) : (
                <span className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-white/15 px-6 text-sm font-semibold text-white/80">
                  <Download className="h-4 w-4" />
                  به‌زودی در مایکت
                </span>
              )}
              <ButtonLink href="/app" variant="ghost" size="lg" className="text-white hover:bg-white/10 hover:text-white">
                استفاده از نسخه وب
              </ButtonLink>
            </div>

            <div className="mt-6">
              <Alert variant="warning" className="border-white/20 bg-white/10 text-white/85">
                تأیید پیامکی فعال نیست؛ در نسخه فعلی ورود فقط با ثبت‌نام اولیه و نگه‌داشتن نشست انجام می‌شود.
              </Alert>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[300px]">
            <div className="absolute inset-x-6 -bottom-6 h-10 rounded-full bg-black/30 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2.2rem] border border-white/20 bg-[#f9f6ee] p-2 shadow-2xl">
              <div className="relative h-[440px] overflow-hidden rounded-[1.8rem] bg-[#f4efe4] text-ink">
                <div className="flex items-center justify-between px-4 pt-4 text-[9px] text-muted">
                  <span>۹:۴۱</span>
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    آنلاین
                  </span>
                </div>
                <div className="px-4 pt-4">
                  <p className="text-[11px] text-muted">سلام، امیرعلی 👋</p>
                  <p className="mt-1 text-base font-extrabold leading-6">امروز کجا نذری هست؟</p>
                </div>
                <div className="relative mx-3 mt-4 h-[210px] overflow-hidden rounded-2xl border border-black/5 bg-gradient-to-br from-[#dcebe4] via-[#f0ead9] to-[#e9dfc6]">
                  <div className="pattern-grid absolute inset-0 opacity-70" />
                  <span className="absolute right-6 top-8 grid h-8 w-8 place-items-center rounded-xl bg-white text-sm shadow-lg">🍲</span>
                  <span className="absolute left-10 top-20 grid h-8 w-8 place-items-center rounded-xl bg-white text-sm shadow-lg">🫖</span>
                  <span className="absolute bottom-8 right-16 grid h-8 w-8 place-items-center rounded-xl bg-white text-sm shadow-lg">🍮</span>
                  <div className="absolute inset-x-3 bottom-3 rounded-xl bg-white/90 p-2.5 shadow-lg backdrop-blur">
                    <p className="text-[10px] font-bold">نذری حضرت ابوالفضل</p>
                    <p className="mt-0.5 text-[8px] text-muted">عدس‌پلو · ۱.۲ کیلومتر · تا ۲۱:۰۰</p>
                  </div>
                </div>
                <div className="flex items-center justify-between px-4 pt-4">
                  <span className="rounded-full bg-white px-3 py-1.5 text-[9px] font-bold text-brand shadow-sm">همه</span>
                  <span className="rounded-full px-3 py-1.5 text-[9px] text-muted">غذای گرم</span>
                  <span className="rounded-full px-3 py-1.5 text-[9px] text-muted">دسر</span>
                </div>
                <div className="mt-3 space-y-2 px-3">
                  {[1, 2].map((item) => (
                    <div key={item} className="flex items-center gap-2 rounded-xl bg-white p-2.5 shadow-sm">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/10 text-xs">{item === 1 ? "🍛" : "🫓"}</span>
                      <div className="flex-1">
                        <p className="text-[9px] font-bold">موکب امام رضا</p>
                        <p className="mt-0.5 text-[7px] text-muted">حلیم · ۲.۴ کیلومتر</p>
                      </div>
                      <span className="text-[8px] font-bold text-brand">جزئیات</span>
                    </div>
                  ))}
                </div>
                <div className="absolute inset-x-3 bottom-2 flex items-center justify-around rounded-2xl border border-black/5 bg-white/95 py-2 shadow-lg backdrop-blur">
                  {[MapPin, Sparkles, QrCode, Smartphone].map((Icon, index) => (
                    <span key={index} className={`grid h-7 w-7 place-items-center rounded-lg ${index === 0 ? "bg-brand text-white" : "text-muted"}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="absolute -left-4 top-10 hidden rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-[10px] font-medium text-white/85 backdrop-blur sm:block">
              <ArrowUpLeft className="mb-1 h-3 w-3" />
              ساخته‌شده برای موبایل
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
