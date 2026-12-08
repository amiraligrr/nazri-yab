"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  BarChart3,
  ChevronLeft,
  CircleUser,
  ClipboardList,
  ExternalLink,
  FileText,
  Flag,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Megaphone,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { clearAdminToken, getAdminToken } from "@/lib/api";
import { adminApi, useAdminApi, type AdminProfile } from "@/lib/admin";
import { cn, initials } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { CreatorSignature } from "@/components/shared/creator-signature";

const groups = [
  {
    title: "عملیات",
    items: [
      { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
      { href: "/admin/reports", label: "گزارش‌ها", icon: ClipboardList },
      { href: "/admin/closure-requests", label: "پایان فعالیت", icon: Flag },
      { href: "/admin/users", label: "کاربران", icon: Users },
    ],
  },
  {
    title: "مالی",
    items: [
      { href: "/admin/donations", label: "حمایت‌ها", icon: HeartHandshake },
      { href: "/admin/supporters", label: "حامیان", icon: BadgeCheck },
    ],
  },
  {
    title: "محتوا",
    items: [
      { href: "/admin/ads", label: "تبلیغات", icon: Megaphone },
      { href: "/admin/moderation", label: "فیلترینگ", icon: ShieldCheck },
      { href: "/admin/support", label: "پشتیبانی", icon: MessageSquare },
    ],
  },
  {
    title: "سیستم",
    items: [
      { href: "/admin/settings", label: "تنظیمات", icon: Settings },
      { href: "/admin/audit", label: "Audit Log", icon: ScrollText },
      { href: "/admin/health", label: "وضعیت فنی", icon: Activity },
      { href: "/admin/analytics", label: "تحلیل‌ها", icon: BarChart3 },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const { data: me } = useAdminApi<{ admin: AdminProfile }>(ready ? "/admin/auth/me" : null);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      router.replace("/admin/login");
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (me?.admin) setProfile(me.admin);
  }, [me]);

  useEffect(() => setOpen(false), [pathname]);

  const activeLabel = useMemo(() => {
    const all = groups.flatMap((group) => group.items);
    const match = [...all].sort((a, b) => b.href.length - a.href.length).find(
      (item) => pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href)),
    );
    return match?.label ?? "پنل مدیریت";
  }, [pathname]);

  async function logout() {
    try {
      await adminApi("/admin/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    clearAdminToken();
    router.replace("/admin/login");
  }

  if (!ready) {
    return <div className="grid min-h-screen place-items-center bg-canvas text-sm text-muted">در حال بررسی دسترسی…</div>;
  }

  return (
    <div className="min-h-screen bg-canvas">
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-[268px] flex-col border-l border-line bg-surface/95 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "translate-x-full lg:translate-x-0",
        )}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <Link href="/admin">
            <Logo />
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-9 w-9 place-items-center rounded-xl border border-line lg:hidden"
            aria-label="بستن منو"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-1.5 text-[9px] font-bold uppercase tracking-wider text-muted/60">{group.title}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12px] font-medium transition",
                        active ? "bg-brand/10 text-brand-strong dark:text-brand" : "text-muted hover:bg-surface-2 hover:text-ink",
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-line/70 p-4">
          <div className="flex items-center gap-2.5 rounded-2xl bg-surface-2/50 p-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-[11px] font-bold text-white dark:text-[#06120f]">
              {profile ? initials(profile.display_name) : "A"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-bold">{profile?.display_name ?? "مدیر"}</p>
              <p className="text-[9px] text-muted">Super Admin</p>
            </div>
            <button type="button" onClick={logout} className="text-muted hover:text-danger" aria-label="خروج">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <CreatorSignature compact className="mt-3 border-0 pt-0 text-[9px]" />
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          aria-label="بستن"
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="lg:mr-[268px]">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/85 backdrop-blur-xl">
          <div className="flex h-[64px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="grid h-9 w-9 place-items-center rounded-xl border border-line lg:hidden"
                aria-label="منو"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="text-[11px] text-muted">پنل مدیریت</span>
              <ChevronLeft className="h-3 w-3 text-muted/50" />
              <span className="text-[12px] font-bold">{activeLabel}</span>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/"
                target="_blank"
                className="hidden items-center gap-1 rounded-xl border border-line px-3 py-2 text-[10px] font-medium text-muted transition hover:text-ink sm:inline-flex"
              >
                <ExternalLink className="h-3 w-3" />
                مشاهده سایت
              </Link>
              <ThemeToggle />
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface-2 text-[10px] font-bold text-muted">
                <CircleUser className="h-4 w-4" />
              </span>
            </div>
          </div>
        </header>

        <main className="px-4 py-5 sm:px-6 sm:py-6">{children}</main>
      </div>
    </div>
  );
}
