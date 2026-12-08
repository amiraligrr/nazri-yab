"use client";

import type { ReactNode } from "react";
import { ChevronRight, ChevronLeft, Inbox } from "lucide-react";
import { cn, faNum } from "@/lib/utils";
import type { Pagination as PaginationType } from "@/lib/admin";

export function AdminPage({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">{title}</h1>
          {description ? <p className="mt-1 text-[11px] leading-6 text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("card overflow-hidden", className)}>
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3.5">
          <div>
            <h2 className="text-[13px] font-bold">{title}</h2>
            {description ? <p className="mt-0.5 text-[10px] text-muted">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "default",
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "brand" | "accent" | "danger" | "success";
  icon?: ReactNode;
}) {
  const tones = {
    default: "bg-surface",
    brand: "bg-brand/5",
    accent: "bg-accent/10",
    danger: "bg-rose-50 dark:bg-rose-500/10",
    success: "bg-emerald-50 dark:bg-emerald-500/10",
  };

  return (
    <div className={cn("rounded-2xl border border-line/70 p-4", tones[tone])}>
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-medium text-muted">{label}</p>
        {icon ? <span className="text-muted/70">{icon}</span> : null}
      </div>
      <p className="mt-2 text-xl font-extrabold leading-tight">{value}</p>
      {hint ? <p className="mt-1 text-[9px] text-muted">{hint}</p> : null}
    </div>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <div className="min-w-[760px]">{children}</div>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th className={cn("whitespace-nowrap px-3 py-2.5 text-right text-[10px] font-bold text-muted", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-3 py-3 align-middle text-[11px]", className)} {...props}>{children}</td>;
}

export function Tr({ children, className }: { children: ReactNode; className?: string }) {
  return <tr className={cn("border-t border-line/50 transition hover:bg-surface-2/40", className)}>{children}</tr>;
}

const statusTones: Record<string, string> = {
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  verified: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  answered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  open: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  needs_revision: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  flagged: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  rejected: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  failed: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  blocked: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  expired: "bg-stone-200 text-stone-700 dark:bg-stone-500/15 dark:text-stone-300",
  closed: "bg-stone-200 text-stone-700 dark:bg-stone-500/15 dark:text-stone-300",
  refunded: "bg-stone-200 text-stone-700 dark:bg-stone-500/15 dark:text-stone-300",
  clean: "bg-surface-2 text-muted",
};

export const STATUS_FA: Record<string, string> = {
  pending: "در انتظار",
  approved: "تأییدشده",
  rejected: "ردشده",
  needs_revision: "نیاز به اصلاح",
  expired: "پایان‌یافته",
  verified: "تأییدشده",
  failed: "ناموفق",
  refunded: "بازگشتی",
  active: "فعال",
  blocked: "مسدود",
  open: "باز",
  answered: "پاسخ داده",
  closed: "بسته",
  flagged: "مشکوک",
  clean: "پاک",
  own: "مالک",
  not_own: "غیرمالک",
  unsure: "نامشخص",
  nazri: "نذری",
  mokeb: "موکب",
  salavati: "ایستگاه صلواتی",
  other: "سایر",
  hot_meal: "غذای گرم",
  breakfast: "صبحانه",
  dessert: "دسر",
  drink: "نوشیدنی",
};

export function Pill({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold", statusTones[value] ?? "bg-surface-2 text-muted", className)}>
      {STATUS_FA[value] ?? value}
    </span>
  );
}

export function Pagination({
  meta,
  onChange,
}: {
  meta?: PaginationType;
  onChange: (page: number) => void;
}) {
  if (!meta || meta.total_pages <= 1) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <p className="text-[10px] text-muted">
        نمایش {faNum(meta.total)} مورد · صفحه {faNum(meta.page)} از {faNum(meta.total_pages)}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={meta.page <= 1}
          onClick={() => onChange(meta.page - 1)}
          className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted disabled:opacity-40"
          aria-label="قبلی"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <span className="rounded-lg bg-surface-2 px-3 py-1.5 text-[10px] font-bold">{faNum(meta.page)}</span>
        <button
          type="button"
          disabled={meta.page >= meta.total_pages}
          onClick={() => onChange(meta.page + 1)}
          className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted disabled:opacity-40"
          aria-label="بعدی"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function EmptyTable({ message, colSpan = 8 }: { message: string; colSpan?: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-12 text-center">
        <Inbox className="mx-auto h-6 w-6 text-muted/50" />
        <p className="mt-2 text-[11px] text-muted">{message}</p>
      </td>
    </tr>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end gap-2">{children}</div>;
}

export function SmallInput({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block">
      {label ? <span className="mb-1 block text-[9px] font-medium text-muted">{label}</span> : null}
      <input className={cn("input-base h-9 rounded-xl px-3 text-[11px]", className)} {...props} />
    </label>
  );
}

export function SmallSelect({
  label,
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block">
      {label ? <span className="mb-1 block text-[9px] font-medium text-muted">{label}</span> : null}
      <select className={cn("input-base h-9 rounded-xl px-3 text-[11px]", className)} {...props}>
        {children}
      </select>
    </label>
  );
}
