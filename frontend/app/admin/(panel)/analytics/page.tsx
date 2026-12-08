"use client";

import { useState } from "react";
import { faNum } from "@/lib/utils";
import { useAdminApi, type DashboardData } from "@/lib/admin";
import { AdminPage, Panel, StatTile } from "@/components/admin/admin-ui";
import { AreaChart, BarList } from "@/components/admin/charts";
import { Alert } from "@/components/ui/alert";

interface Analytics extends DashboardData {
  top_provinces?: { province: string; count: number }[];
  moderation?: { rules_active: number; blocked_events_30d: number; flagged_events_30d: number };
  support?: { open: number; answered: number };
  supporters?: { count: number; total: number };
}

export default function AdminAnalyticsPage() {
  const [range, setRange] = useState(30);
  const { data, loading, error } = useAdminApi<Analytics>(`/admin/analytics?range=${range}`);

  return (
    <AdminPage
      title="تحلیل‌ها"
      description="آمار تجمیعی کاربران، گزارش‌ها، حمایت‌ها و فیلترینگ از داده واقعی."
      actions={
        <div className="flex rounded-xl border border-line bg-surface p-1">
          {[7, 30, 90].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRange(value)}
              className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold ${range === value ? "bg-brand text-white dark:text-[#06120f]" : "text-muted"}`}
            >
              {faNum(value)} روز
            </button>
          ))}
        </div>
      }
    >
      {error ? <Alert variant="error">{error}</Alert> : null}
      {loading || !data ? (
        <div className="h-72 animate-pulse rounded-3xl bg-surface-2" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label="کاربران فعال روزانه" value={faNum(data.users.dau)} hint={`${faNum(data.users.mau)} فعال ماهانه`} tone="brand" />
            <StatTile label="نرخ تأیید گزارش" value={`${data.reports.total ? Math.round((data.reports.approved / data.reports.total) * 100) : 0}%`} hint={`${faNum(data.reports.approved)} از ${faNum(data.reports.total)}`} tone="success" />
            <StatTile label="قواعد فیلترینگ فعال" value={faNum(data.moderation?.rules_active ?? 0)} hint={`${faNum(data.moderation?.flagged_events_30d ?? 0)} مورد مشکوک ۳۰ روز`} />
            <StatTile label="پیام‌های پشتیبانی باز" value={faNum(data.support?.open ?? 0)} hint={`${faNum(data.support?.answered ?? 0)} پاسخ داده‌شده`} tone={(data.support?.open ?? 0) > 0 ? "accent" : "default"} />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="رشد کاربران" description={`${faNum(range)} روز اخیر`}>
              <AreaChart data={data.series.users ?? []} />
            </Panel>
            <Panel title="فعالیت کاربران" description="نشست‌های یکتا">
              <AreaChart data={data.series.activity ?? []} color="#8b5cf6" />
            </Panel>
            <Panel title="گزارش‌های ثبت‌شده">
              <AreaChart data={data.series.reports ?? []} />
            </Panel>
            <Panel title="حمایت‌ها" description="تعداد تراکنش تأییدشده">
              <AreaChart data={data.series.donations_count ?? []} color="#10b981" />
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="شهرهای پرگزارش">
              <BarList data={data.top_cities.map((item) => ({ label: item.city, value: item.count }))} />
            </Panel>
            <Panel title="استان‌های پرگزارش">
              <BarList data={(data.top_provinces ?? []).map((item) => ({ label: item.province, value: item.count }))} color="rgb(var(--accent))" />
            </Panel>
            <Panel title="دسته‌های غذایی">
              <BarList
                data={data.reports_by_food.map((item) => ({
                  label: { hot_meal: "غذای گرم", breakfast: "صبحانه", dessert: "دسر", drink: "نوشیدنی", other: "سایر" }[item.food_category] ?? item.food_category,
                  value: Number(item.total),
                }))}
                color="#f59e0b"
              />
            </Panel>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Panel title="حمایت مالی">
              <p className="text-[10px] text-muted">مجموع تأییدشده</p>
              <p className="mt-1 text-lg font-extrabold">{faNum(data.donations.verified_total_toman)} تومان</p>
              <p className="mt-1 text-[9px] text-muted">{faNum(data.donations.verified_count)} تراکنش · {faNum(data.supporters?.count ?? 0)} حامی</p>
            </Panel>
            <Panel title="فیلترینگ">
              <p className="text-[10px] text-muted">مسدودشده ۳۰ روز</p>
              <p className="mt-1 text-lg font-extrabold">{faNum(data.moderation?.blocked_events_30d ?? 0)}</p>
              <p className="mt-1 text-[9px] text-muted">مشکوک: {faNum(data.moderation?.flagged_events_30d ?? 0)}</p>
            </Panel>
            <Panel title="تبلیغات">
              <p className="text-[10px] text-muted">نمایش / کلیک</p>
              <p className="mt-1 text-lg font-extrabold">{faNum(data.ads.impressions)} / {faNum(data.ads.clicks)}</p>
              <p className="mt-1 text-[9px] text-muted">{faNum(data.ads.active)} بنر فعال</p>
            </Panel>
          </div>
        </>
      )}
    </AdminPage>
  );
}
