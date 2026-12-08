"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  ClipboardCheck,
  Clock3,
  Flag,
  HeartHandshake,
  MessageSquare,
  ShieldAlert,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { useAdminApi, type DashboardData } from "@/lib/admin";
import { faNum, toman } from "@/lib/utils";
import { AdminPage, Panel, StatTile, Pill } from "@/components/admin/admin-ui";
import { AreaChart, BarList } from "@/components/admin/charts";
import { Skeleton } from "@/components/ui/skeleton";

const ranges = [7, 30, 90];

export default function AdminDashboardPage() {
  const [range, setRange] = useState(30);
  const { data, loading, error } = useAdminApi<DashboardData>(`/admin/dashboard?range=${range}`);

  return (
    <AdminPage
      title="داشبورد"
      description="نمای کلی پلتفرم بر اساس داده واقعی دیتابیس. هیچ آمار ساختگی نمایش داده نمی‌شود."
      actions={
        <div className="flex rounded-xl border border-line bg-surface p-1">
          {ranges.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRange(value)}
              className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold transition ${
                range === value ? "bg-brand text-white dark:text-[#06120f]" : "text-muted"
              }`}
            >
              {faNum(value)} روز
            </button>
          ))}
        </div>
      }
    >
      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-[11px] text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {loading || !data ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="کل کاربران"
              value={faNum(data.users.total)}
              hint={`${faNum(data.users.today)} نفر امروز · ${faNum(data.users.blocked)} مسدود`}
              icon={<Users className="h-4 w-4" />}
              tone="brand"
            />
            <StatTile
              label="کاربران فعال"
              value={faNum(data.users.dau)}
              hint={`${faNum(data.users.mau)} فعال ماهانه`}
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <StatTile
              label="گزارش‌های در انتظار"
              value={faNum(data.reports.pending)}
              hint={`${faNum(data.reports.flagged)} مورد مشکوک · ${faNum(data.reports.today)} امروز`}
              icon={<Clock3 className="h-4 w-4" />}
              tone="accent"
            />
            <StatTile
              label="نذری‌های فعال"
              value={faNum(data.reports.active)}
              hint={`${faNum(data.reports.approved)} تأییدشده از کل`}
              icon={<ClipboardCheck className="h-4 w-4" />}
              tone="success"
            />
            <StatTile
              label="حمایت موفق"
              value={toman(data.donations.verified_total_toman)}
              hint={`${faNum(data.donations.verified_count)} تراکنش · ${faNum(data.donations.supporters)} حامی`}
              icon={<HeartHandshake className="h-4 w-4" />}
              tone="success"
            />
            <StatTile
              label="حمایت امروز"
              value={toman(data.donations.today_total_toman)}
              hint={`${faNum(data.donations.today_count)} تراکنش امروز`}
              icon={<Banknote className="h-4 w-4" />}
            />
            <StatTile
              label="تراکنش ناموفق"
              value={faNum(data.donations.failed_count)}
              hint="بررسی امضا ناموفق یا خرید نامعتبر"
              icon={<ShieldAlert className="h-4 w-4" />}
              tone={data.donations.failed_count > 0 ? "danger" : "default"}
            />
            <StatTile
              label="تبلیغات فعال"
              value={faNum(data.ads.active)}
              hint={`${faNum(data.ads.impressions)} نمایش · ${faNum(data.ads.clicks)} کلیک`}
              icon={<BadgeCheck className="h-4 w-4" />}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
            <div className="space-y-4">
              <Panel title="رشد کاربران" description={`ثبت‌نام روزانه در ${faNum(range)} روز اخیر`}>
                <AreaChart data={data.series.users ?? []} label="کاربران جدید" />
              </Panel>
              <div className="grid gap-4 sm:grid-cols-2">
                <Panel title="گزارش‌های ثبت‌شده" description="ثبت روزانه">
                  <AreaChart data={data.series.reports ?? []} height={150} />
                </Panel>
                <Panel title="گزارش‌های تأییدشده" description="تأیید روزانه">
                  <AreaChart data={data.series.approved ?? []} height={150} color="rgb(var(--accent))" />
                </Panel>
                <Panel title="مبلغ حمایت‌ها" description="تومان · تأییدشده">
                  <AreaChart data={data.series.donations_amount ?? []} height={150} color="#10b981" />
                </Panel>
                <Panel title="فعالیت کاربران" description="نشست‌های یکتا">
                  <AreaChart data={data.series.activity ?? []} height={150} color="#8b5cf6" />
                </Panel>
              </div>
            </div>

            <div className="space-y-4">
              <Panel title="گزارش‌ها بر اساس وضعیت">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ["pending", data.reports.pending],
                    ["approved", data.reports.approved],
                    ["needs_revision", data.reports.needs_revision],
                    ["rejected", data.reports.rejected],
                    ["expired", data.reports.expired],
                    ["flagged", data.reports.flagged],
                  ].map(([status, value]) => (
                    <div key={String(status)} className="flex items-center justify-between rounded-xl bg-surface-2/40 px-3 py-2">
                      <Pill value={String(status)} />
                      <span className="text-[12px] font-bold">{faNum(Number(value))}</span>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title="شهرهای پرگزارش" description={`در ${faNum(range)} روز اخیر`}>
                <BarList data={data.top_cities.map((item) => ({ label: item.city, value: item.count }))} />
              </Panel>

              <Panel title="اقدام‌های سریع">
                <div className="grid gap-2">
                  {[
                    { href: "/admin/reports?status=pending", label: "بررسی گزارش‌های در انتظار", icon: ClipboardCheck, value: data.reports.pending },
                    { href: "/admin/reports?flagged=1", label: "موارد مشکوک فیلترینگ", icon: Flag, value: data.reports.flagged },
                    { href: "/admin/closure-requests", label: "درخواست‌های پایان فعالیت", icon: ShieldAlert },
                    { href: "/admin/support", label: "پیام‌های پشتیبانی", icon: MessageSquare, value: data.support?.open },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center justify-between rounded-xl border border-line/60 px-3 py-2.5 text-[11px] font-medium transition hover:border-brand/25 hover:bg-brand/[0.03]"
                    >
                      <span className="flex items-center gap-2">
                        <item.icon className="h-3.5 w-3.5 text-brand" />
                        {item.label}
                      </span>
                      <span className="flex items-center gap-1.5 text-muted">
                        {typeof item.value === "number" ? <span className="font-bold">{faNum(item.value)}</span> : null}
                        <ArrowLeft className="h-3 w-3" />
                      </span>
                    </Link>
                  ))}
                </div>
              </Panel>

              <Panel title="توزیع نوع نذری">
                <BarList
                  data={data.reports_by_type.map((item) => ({ label: String(item.report_type), value: Number(item.total) }))}
                  color="rgb(var(--accent))"
                />
              </Panel>
            </div>
          </div>
        </>
      )}
    </AdminPage>
  );
}
