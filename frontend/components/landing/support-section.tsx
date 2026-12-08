"use client";

import Link from "next/link";
import { ArrowLeft, BadgeCheck, HeartHandshake, Lock, Smartphone, Sparkles, Users } from "lucide-react";
import { useApi } from "@/lib/hooks";
import type { DonationProduct, Supporter } from "@/lib/types";
import { faNum, toman } from "@/lib/utils";
import { SectionHeading } from "@/components/shared/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function SupportSection() {
  const { data: products } = useApi<{ products: DonationProduct[]; enabled: boolean }>("/donation-products", { auth: "none" });
  const { data: supportersData } = useApi<{ supporters: Supporter[]; totals: { donors: number; public_total_toman: number } }>(
    "/supporters",
    { auth: "none" },
  );

  const supporters = supportersData?.supporters ?? [];
  const totals = supportersData?.totals;

  return (
    <section id="support" className="relative overflow-hidden py-20">
      <div className="absolute inset-0 bg-gradient-to-b from-brand/[0.05] via-transparent to-accent/[0.06]" />
      <div className="container-page relative">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <div>
            <SectionHeading
              align="start"
              eyebrow="حمایت مردمی"
              title="با هم نگهش می‌داریم"
              description="نذری‌یاب نه فروشگاه است نه واسه‌ی نذری؛ فقط نقشه‌ای است که مردم برای هم می‌سازند. حمایت شما هزینه سرور، بررسی گزارش‌ها و توسعه را پوشش می‌دهد."
            />

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                { icon: BadgeCheck, title: "بررسی انسانی", text: "هر گزارش قبل از انتشار بررسی می‌شود." },
                { icon: Lock, title: "پرداخت امن", text: "تأیید پرداخت فقط سمت سرور و با امضای مایکت." },
                { icon: Users, title: "شفاف", text: "نام حامیان فقط با رضایت خودشان نمایش داده می‌شود." },
                { icon: Sparkles, title: "بدون تبعیض", text: "حمایت مالی هیچ اولویتی در نمایش نذری‌ها نمی‌دهد." },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-line/70 bg-surface/60 p-4 backdrop-blur">
                  <item.icon className="h-4 w-4 text-brand" />
                  <p className="mt-2 text-[13px] font-bold">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-6 text-muted">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 bg-surface-2/60 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent/15 text-accent">
                  <HeartHandshake className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold">حمایت از نذری‌یاب</p>
                  <p className="text-[10px] text-muted">
                    {totals ? `${faNum(totals.donors)} حامی تا امروز` : "در حال دریافت آمار"}
                  </p>
                </div>
              </div>
              {totals && totals.public_total_toman > 0 ? (
                <Badge className="bg-brand/10 text-brand-strong dark:text-brand">{toman(totals.public_total_toman)}</Badge>
              ) : null}
            </div>

            <div className="p-5">
              {products && products.products.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {products.products.slice(0, 4).map((product) => (
                    <Link
                      key={product.product_id}
                      href="/app/support"
                      className="rounded-2xl border border-line/70 bg-surface-2/40 p-4 text-center transition hover:border-brand/30 hover:bg-brand/[0.04]"
                    >
                      <p className="text-lg font-extrabold text-ink">{faNum(product.amount_toman)}</p>
                      <p className="mt-0.5 text-[10px] text-muted">تومان</p>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-line p-5 text-center">
                  <p className="text-xs font-medium text-muted">بسته‌های حمایت هنوز در مایکت پیکربندی نشده‌اند.</p>
                </div>
              )}

              <div className="mt-4 rounded-2xl bg-brand/5 p-4 dark:bg-brand/10">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-brand-strong dark:text-brand">
                  <Smartphone className="h-3.5 w-3.5" />
                  پرداخت فقط از طریق اپلیکیشن اندروید
                </p>
                <p className="mt-1.5 text-[11px] leading-6 text-muted">
                  پرداخت درون‌برنامه‌ای مایکت است و فقط پس از تأیید امضای خرید در سرور ثبت می‌شود. مبلغ هر حمایت به‌صورت
                  پیش‌فرض خصوصی است.
                </p>
              </div>

              <ButtonLink href="/app/support" className="mt-4 w-full" size="md">
                جزئیات و تاریخچه حمایت
                <ArrowLeft className="h-4 w-4" />
              </ButtonLink>
            </div>

            <div className="border-t border-line/70 bg-surface-2/40 px-5 py-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-muted">حامیان همراه</p>
                <span className="text-[10px] text-muted/70">با رضایت خودشان</span>
              </div>
              {supporters.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {supporters.slice(0, 8).map((supporter) => (
                    <span
                      key={`${supporter.display_name}-${supporter.donations_count}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-surface px-2.5 py-1.5 text-[10px] font-medium text-ink"
                    >
                      <span className="grid h-4 w-4 place-items-center rounded-full bg-brand/15 text-[8px] font-bold text-brand">
                        {supporter.display_name.slice(0, 1)}
                      </span>
                      {supporter.display_name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[11px] leading-6 text-muted">
                  هنوز هیچ حامی، اجازه نمایش نامش را نداده است. اولین نفر باش.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
