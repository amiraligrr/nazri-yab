"use client";

import Link from "next/link";
import { AlertTriangle, Database, HardDrive, RefreshCw, Server, Timer } from "lucide-react";
import { useAdminApi } from "@/lib/admin";
import { faNum, formatJalali } from "@/lib/utils";
import { AdminPage, Panel, StatTile } from "@/components/admin/admin-ui";
import { Alert } from "@/components/ui/alert";

interface Health {
  app: { environment: string; debug: boolean; php_version: string; timezone: string; server_time: string; api_version: string };
  database: { connected: boolean; latency_ms: number | null };
  storage: { uploads_bytes: number; uploads_mb: number; disk_free_mb: number | null; disk_total_mb: number | null };
  cron: { last_run: string | null };
  recent_errors: { level: string; channel: string; message: string; created_at: string }[];
}

interface LogRow {
  id: number;
  level: string;
  channel: string;
  message: string;
  created_at: string;
}

export default function AdminHealthPage() {
  const { data, loading, error, reload } = useAdminApi<Health>("/admin/system/health");
  const { data: logs } = useAdminApi<LogRow[]>("/admin/system/logs?level=error&per_page=15");

  return (
    <AdminPage
      title="وضعیت فنی"
      description="نمای کلی سلامت سرویس. هیچ کلید، توکن یا رمزی در این صفحه نمایش داده نمی‌شود."
      actions={
        <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted">
          <RefreshCw className="h-3.5 w-3.5" />
          بررسی مجدد
        </button>
      }
    >
      {error ? <Alert variant="error">{error}</Alert> : null}

      {loading || !data ? (
        <div className="h-64 animate-pulse rounded-3xl bg-surface-2" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="اتصال دیتابیس"
              value={data.database.connected ? "سالم" : "قطع"}
              hint={data.database.connected ? "PDO / MySQL" : "بررسی لاگ‌ها لازم است"}
              tone={data.database.connected ? "success" : "danger"}
              icon={<Database className="h-4 w-4" />}
            />
            <StatTile label="فضای آپلود" value={`${faNum(data.storage.uploads_mb)} MB`} hint={`${faNum(data.storage.uploads_bytes)} بایت`} icon={<HardDrive className="h-4 w-4" />} />
            <StatTile
              label="فضای دیسک آزاد"
              value={data.storage.disk_free_mb !== null ? `${faNum(Math.round(data.storage.disk_free_mb))} MB` : "—"}
              hint={data.storage.disk_total_mb ? `از ${faNum(Math.round(data.storage.disk_total_mb))} MB` : undefined}
              icon={<Server className="h-4 w-4" />}
            />
            <StatTile label="آخرین اجرای Cron" value={data.cron.last_run ? formatJalali(data.cron.last_run, true) : "ثبت نشده"} hint="انقضای گزارش‌ها و پاکسازی" tone={data.cron.last_run ? "success" : "accent"} icon={<Timer className="h-4 w-4" />} />
          </div>

          <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr] xl:items-start">
            <Panel title="محیط اجرا">
              <dl className="space-y-2 text-[10px]">
                {[
                  ["محیط", data.app.environment],
                  ["حالت Debug", data.app.debug ? "فعال (در Production باید خاموش باشد)" : "خاموش"],
                  ["نسخه PHP", data.app.php_version],
                  ["منطقه زمانی", data.app.timezone],
                  ["زمان سرور", formatJalali(data.app.server_time, true)],
                  ["نسخه API", data.app.api_version],
                ].map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between rounded-lg bg-surface-2/40 px-2.5 py-1.5">
                    <dt className="text-muted">{key}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </Panel>

            <Panel title="خطاهای اخیر" description="آخرین خطاهای ثبت‌شده در system_logs">
              {data.recent_errors.length === 0 ? (
                <p className="rounded-xl bg-emerald-50 p-4 text-center text-[10px] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  خطای اخیر ثبت نشده است.
                </p>
              ) : (
                <div className="space-y-2">
                  {data.recent_errors.map((item, index) => (
                    <div key={index} className="rounded-xl border border-rose-200 bg-rose-50/60 p-2.5 dark:border-rose-500/20 dark:bg-rose-500/5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold text-rose-700 dark:text-rose-300">
                          <AlertTriangle className="h-3 w-3" />
                          {item.channel}
                        </span>
                        <span className="text-[8px] text-muted">{formatJalali(item.created_at, true)}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-5">{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
              <Link href="/admin/audit" className="mt-3 inline-block text-[10px] font-bold text-brand">
                مشاهده لاگ‌های سیستم
              </Link>
            </Panel>
          </div>

          <Panel title="لاگ‌های خطا" description="۱۵ مورد آخر">
            <div className="space-y-1.5">
              {(logs ?? []).map((log) => (
                <div key={log.id} className="flex items-center justify-between gap-3 rounded-lg border border-line/50 px-2.5 py-2 text-[9px]">
                  <span className="truncate text-muted">{log.message}</span>
                  <span className="shrink-0 text-muted/70">{formatJalali(log.created_at, true)}</span>
                </div>
              ))}
              {(logs ?? []).length === 0 ? <p className="py-3 text-center text-[10px] text-muted">خطایی نیست.</p> : null}
            </div>
          </Panel>
        </>
      )}
    </AdminPage>
  );
}
