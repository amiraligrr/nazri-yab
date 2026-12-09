"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Download,
  HeartHandshake,
  Lock,
  MessageSquare,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { ApiError, api, getUserToken } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { Donation, DonationProduct, PublicSettings, Supporter, SupportMessage } from "@/lib/types";
import { faNum, formatJalali, toman } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";

const donationStatus = {
  verified: { label: "تأییدشده", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
  pending: { label: "در انتظار", tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  failed: { label: "ناموفق", tone: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300" },
  refunded: { label: "بازگشتی", tone: "bg-stone-200 text-stone-700 dark:bg-stone-500/15 dark:text-stone-300" },
};

export default function SupportPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const { data: settings } = useApi<PublicSettings>("/settings", { auth: "none" });
  const [store, setStore] = useState<"myket" | "bazaar">("myket");
  const { data: productsData } = useApi<{ products: DonationProduct[]; stores: Record<string, { enabled: boolean }> }>(
    `/donation-products?store=${store}`,
    { auth: "none" },
  );
  const { data: supportersData } = useApi<{ supporters: Supporter[]; totals: { donors: number; public_total_toman: number } }>(
    "/supporters",
    { auth: "none" },
  );
  const { data: donations, loading: donationsLoading, reload: reloadDonations } = useApi<Donation[]>(
    loggedIn ? "/users/me/donations" : null,
  );
  const { data: messages, reload: reloadMessages } = useApi<SupportMessage[]>(
    loggedIn ? "/users/me/support-messages" : null,
  );

  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setLoggedIn(Boolean(getUserToken()));
  }, []);

  const androidUrl =
    (store === "myket" ? settings?.brand.android_url : settings?.brand.android_url_bazaar)?.trim() || "";
  const storeLabel = store === "myket" ? "مایکت" : "بازار";
  const storeEnabled = productsData?.stores?.[store]?.enabled ?? false;
  const products = productsData?.products ?? [];
  const supporters = supportersData?.supporters ?? [];
  const totals = supportersData?.totals;

  async function sendMessage() {
    setSending(true);
    setFormError(null);
    setFieldErrors({});
    setSent(false);

    try {
      await api("/support/messages", {
        method: "POST",
        auth: loggedIn ? "user" : "none",
        body: {
          name: loggedIn ? undefined : name.trim() || undefined,
          subject: subject.trim(),
          message: message.trim(),
        },
      });
      setSent(true);
      setSubject("");
      setMessage("");
      if (loggedIn) reloadMessages();
    } catch (exception) {
      if (exception instanceof ApiError) {
        setFormError(exception.message);
        setFieldErrors(exception.fields ?? {});
      } else {
        setFormError("ارسال پیام انجام نشد.");
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="container-page max-w-5xl pt-6">
      <div className="relative overflow-hidden rounded-3xl border border-line/80 bg-gradient-to-l from-brand/10 via-surface to-accent/10 p-6 sm:p-8">
        <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-[10px] font-bold text-accent">
              <HeartHandshake className="h-3.5 w-3.5" />
              حمایت از نذری‌یاب
            </span>
            <h1 className="mt-3 text-2xl font-extrabold">با هم نگهش می‌داریم</h1>
            <p className="mt-2 max-w-xl text-[12px] leading-7 text-muted">
              نذری‌یاب رایگان است و از فروش نذری درآمدی ندارد. حمایت‌ها صرف سرور، بررسی گزارش‌ها و توسعه اپلیکیشن می‌شود.
              مبلغ حمایت به‌صورت پیش‌فرض خصوصی است.
            </p>
          </div>
          <div className="rounded-2xl border border-line/70 bg-surface/70 px-4 py-3 text-center backdrop-blur">
            <p className="text-[10px] text-muted">حامیان همراه</p>
            <p className="mt-1 text-xl font-extrabold">{totals ? faNum(totals.donors) : "—"}</p>
            {totals && totals.public_total_toman > 0 ? (
              <p className="mt-0.5 text-[9px] text-muted">{toman(totals.public_total_toman)} عمومی</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">حمایت مالی</h2>
            <div className="flex rounded-xl border border-line bg-surface-2/40 p-0.5">
              {(["myket", "bazaar"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStore(value)}
                  className={`rounded-lg px-3 py-1.5 text-[9px] font-bold transition ${
                    store === value ? "bg-surface text-brand shadow-sm" : "text-muted"
                  }`}
                >
                  {value === "myket" ? "مایکت" : "بازار"}
                </button>
              ))}
            </div>
          </div>

          {!storeEnabled ? (
            <div className="mt-3">
              <Alert variant="warning">
                پرداخت {storeLabel} هنوز در تنظیمات فعال نشده است. تا فعال‌شدن، پرداخت این فروشگاه ثبت نمی‌شود.
              </Alert>
            </div>
          ) : null}

          {products.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {products.map((product) => (
                <div key={product.product_id} className="rounded-2xl border border-line/70 bg-surface-2/30 p-3.5 text-center">
                  <p className="text-base font-extrabold">{faNum(product.amount_toman)}</p>
                  <p className="mt-0.5 text-[9px] text-muted">تومان</p>
                  <p className="mt-1 line-clamp-1 text-[9px] text-muted">{product.title}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-line p-5 text-center">
              <p className="text-[11px] font-medium text-muted">بسته‌های حمایت هنوز در مایکت پیکربندی نشده‌اند.</p>
              <p className="mt-1 text-[10px] text-muted/80">مدیر باید شناسه محصولات مایکت را در پنل ثبت کند.</p>
            </div>
          )}

          <div className="mt-4 rounded-2xl bg-brand/5 p-4 dark:bg-brand/10">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-brand-strong dark:text-brand">
              <Smartphone className="h-3.5 w-3.5" />
              پرداخت فقط در اپلیکیشن اندروید
            </p>
            <p className="mt-1.5 text-[10px] leading-6 text-muted">
              پرداخت {storeLabel === "مایکت" ? "از طریق پرداخت درون‌برنامه‌ای مایکت و با بررسی امضای خرید" : "از طریق API رسمی پرداخت بازار و دریافت توکن خرید"} انجام می‌شود. سرور فقط خرید تأییدشده را ثبت می‌کند و در نسخه وب امکان پرداخت وجود ندارد.
            </p>
          </div>

          <div className="mt-4">
            {androidUrl ? (
              <ButtonLink href={androidUrl} external className="w-full" size="md">
                <Download className="h-4 w-4" />
                دریافت نسخه {storeLabel}
              </ButtonLink>
            ) : (
              <div className="rounded-2xl border border-line/70 bg-surface-2/40 px-4 py-3 text-center text-[11px] font-medium text-muted">
                لینک دریافت نسخه {storeLabel} هنوز تنظیم نشده است.
              </div>
            )}
          </div>

          <div className="mt-5 space-y-2 border-t border-line/60 pt-4">
            {[
              [BadgeCheck, "تأیید سمت سرور", "بدون اعتماد به پاسخ کلاینت؛ امضای خرید بررسی می‌شود."],
              [Lock, "حریم خصوصی مالی", "مبلغ به‌صورت پیش‌فرض خصوصی است و فقط با رضایت نمایش داده می‌شود."],
              [Sparkles, "بدون تبعیض", "حمایت مالی هیچ اولویتی در نمایش نذری‌ها ایجاد نمی‌کند."],
            ].map(([Icon, title, description]) => {
              const IconComponent = Icon as typeof BadgeCheck;
              return (
                <div key={String(title)} className="flex items-start gap-2.5">
                  <IconComponent className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  <p className="text-[10px] leading-5 text-muted">
                    <span className="font-bold text-ink">{String(title)}: </span>
                    {String(description)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-4">
          {loggedIn ? (
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">تاریخچه حمایت من</h2>
                <Receipt className="h-4 w-4 text-muted" />
              </div>
              <div className="mt-3 space-y-2">
                {donationsLoading ? (
                  <div className="h-16 animate-pulse rounded-2xl bg-surface-2" />
                ) : (donations ?? []).length === 0 ? (
                  <p className="rounded-2xl bg-surface-2/40 p-4 text-center text-[10px] text-muted">
                    هنوز حمایتی ثبت نکرده‌ای. اولین حامی باش.
                  </p>
                ) : (
                  (donations ?? []).slice(0, 6).map((donation) => {
                    const status = donationStatus[donation.status] ?? donationStatus.pending;
                    return (
                      <div key={donation.public_id} className="flex items-center justify-between gap-3 rounded-2xl border border-line/60 p-3">
                        <div>
                          <p className="text-[12px] font-bold">{toman(donation.amount_toman)}</p>
                          <p className="mt-0.5 text-[9px] text-muted">
                            {formatJalali(donation.created_at, true)} · {donation.store === "bazaar" ? "بازار" : "مایکت"} · {donation.public_id}
                          </p>
                        </div>
                        <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${status.tone}`}>{status.label}</span>
                      </div>
                    );
                  })
                )}
              </div>
              <button type="button" onClick={reloadDonations} className="mt-3 text-[10px] font-bold text-brand">
                به‌روزرسانی
              </button>
            </section>
          ) : null}

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">حامیان همراه</h2>
              <Users className="h-4 w-4 text-muted" />
            </div>
            {supporters.length > 0 ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {supporters.slice(0, 10).map((supporter) => (
                  <div key={`${supporter.display_name}-${supporter.donations_count}`} className="flex items-center gap-2 rounded-xl bg-surface-2/40 p-2.5">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand/15 text-[10px] font-bold text-brand">
                      {supporter.display_name.slice(0, 1)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-bold">{supporter.display_name}</p>
                      <p className="text-[8px] text-muted">
                        {supporter.total_toman ? toman(supporter.total_toman) : "مبلغ خصوصی"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-2xl bg-surface-2/40 p-4 text-center text-[10px] text-muted">
                هنوز حامی‌ای اجازه نمایش نامش را نداده است.
              </p>
            )}
          </section>
        </div>
      </div>

      <section id="contact" className="mt-5 grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <MessageSquare className="h-4 w-4 text-brand" />
            پشتیبانی
          </h2>
          <p className="mt-1 text-[11px] leading-6 text-muted">
            برای مشکل گزارش، بازیابی حساب یا هر پیشنهادی پیام بده. پاسخ از طریق همین صفحه و ایمیل پشتیبانی اطلاع داده
            می‌شود.
          </p>

          <div className="mt-4 grid gap-3">
            {!loggedIn ? (
              <Field label="نام" error={fieldErrors.name}>
                <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="نام نمایشی" />
              </Field>
            ) : null}
            <Field label="موضوع" required error={fieldErrors.subject}>
              <Input value={subject} onChange={(event) => setSubject(event.target.value.slice(0, 120))} placeholder="مثلاً: پیگیری وضعیت گزارش" />
            </Field>
            <Field label="پیام" required error={fieldErrors.message}>
              <Textarea
                value={message}
                onChange={(event) => setMessage(event.target.value.slice(0, 4000))}
                rows={4}
                placeholder="توضیح کامل بنویس…"
              />
            </Field>
            {formError ? <FormError message={formError} /> : null}
            {sent ? (
              <Alert variant="success" title="پیام ثبت شد">
                در اولین فرصت بررسی می‌شود. شماره پیگیری در همین صفحه نمایش داده می‌شود.
              </Alert>
            ) : null}
            <Button onClick={sendMessage} loading={sending} disabled={!subject.trim() || message.trim().length < 10}>
              ارسال پیام
            </Button>
            {!loggedIn ? (
              <p className="text-[10px] text-muted">
                بدون حساب هم می‌توانی پیام بدهی؛ برای پیگیری تاریخچه،{" "}
                <Link href="/onboarding" className="font-bold text-brand">
                  پروفایل بساز
                </Link>
                .
              </p>
            ) : null}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-bold">پیام‌های من</h2>
          {!loggedIn ? (
            <EmptyState
              icon={MessageSquare}
              title="برای دیدن تاریخچه وارد شو"
              description="با ساخت پروفایل، پاسخ‌های پشتیبانی را همین‌جا می‌بینی."
              actionLabel="ساخت پروفایل"
              actionHref="/onboarding"
              className="mt-3 border-0 bg-transparent py-8"
            />
          ) : (messages ?? []).length === 0 ? (
            <p className="mt-3 rounded-2xl bg-surface-2/40 p-4 text-center text-[10px] text-muted">هنوز پیامی ارسال نکرده‌ای.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {(messages ?? []).map((item) => (
                <details key={item.public_id} className="rounded-2xl border border-line/60 bg-surface-2/25 p-3">
                  <summary className="cursor-pointer list-none text-[11px] font-bold">
                    <span className="flex items-center justify-between gap-2">
                      <span className="line-clamp-1">{item.subject}</span>
                      <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[8px] font-medium text-muted">
                        {item.status === "answered" ? "پاسخ داده شد" : item.status === "closed" ? "بسته" : "در انتظار"}
                      </span>
                    </span>
                  </summary>
                  <p className="mt-2 whitespace-pre-line text-[10px] leading-6 text-muted">{item.message}</p>
                  {item.reply ? (
                    <div className="mt-2 rounded-xl bg-brand/5 p-2.5 text-[10px] leading-6 dark:bg-brand/10">
                      <span className="font-bold text-brand">پاسخ پشتیبانی: </span>
                      {item.reply}
                    </div>
                  ) : null}
                </details>
              ))}
            </div>
          )}
          {loggedIn ? (
            <button type="button" onClick={reloadMessages} className="mt-3 text-[10px] font-bold text-brand">
              به‌روزرسانی پیام‌ها
            </button>
          ) : null}
        </div>
      </section>

      <div className="mt-6 flex items-center justify-center gap-1.5 text-[10px] text-muted">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
        هیچ پرداختی بدون تأیید امضا در سرور ثبت نمی‌شود.
      </div>

      <div className="mt-6 text-center">
        <Link href="/app" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand">
          بازگشت به نذری‌ها
          <ArrowLeft className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
