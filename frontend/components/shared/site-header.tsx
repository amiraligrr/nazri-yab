"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Plus, UserRound, X } from "lucide-react";
import { getUserToken } from "@/lib/api";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { cn, initials } from "@/lib/utils";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { ButtonLink } from "../ui/button";

const siteNav = [
  { href: "/app", label: "نذری‌ها" },
  { href: "/app/map", label: "نقشه" },
  { href: "/#how", label: "چطور کار می‌کند" },
  { href: "/app/support", label: "حمایت" },
];

const appNav = [
  { href: "/app", label: "نذری‌ها" },
  { href: "/app/map", label: "نقشه" },
  { href: "/app/reports", label: "گزارش‌های من" },
  { href: "/app/support", label: "حمایت" },
];

export function SiteHeader({ mode = "site" }: { mode?: "site" | "app" }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [mounted, setMounted] = useState(false);
  const nav = mode === "app" ? appNav : siteNav;

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mounted) return;
    const token = getUserToken();
    if (!token) {
      setUser(null);
      return;
    }
    const controller = new AbortController();
    api<{ user: User }>("/users/me", { auth: "user", signal: controller.signal })
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
    return () => controller.abort();
  }, [mounted, pathname]);

  useEffect(() => {
    const onAuth = () => {
      const token = getUserToken();
      if (!token) {
        setUser(null);
        return;
      }
      api<{ user: User }>("/users/me")
        .then((data) => setUser(data.user))
        .catch(() => setUser(null));
    };
    window.addEventListener("nazri:auth", onAuth);
    return () => window.removeEventListener("nazri:auth", onAuth);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled ? "border-b border-line/70 bg-canvas/85 backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <Link href="/" aria-label="نذری‌یاب" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="ناوبری اصلی">
          {nav.map((item) => {
            const active = item.href.startsWith("/#")
              ? false
              : pathname === item.href || (item.href !== "/app" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-xl px-4 py-2 text-sm font-medium transition",
                  active ? "bg-brand/10 text-brand-strong" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:grid" />
          <ButtonLink href="/app/reports/new" size="sm" className="hidden sm:inline-flex">
            <Plus className="h-4 w-4" />
            ثبت نذری
          </ButtonLink>
          {mounted && user ? (
            <Link
              href="/app/me"
              className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-sm font-bold text-white shadow-soft transition hover:bg-brand-strong dark:text-[#06120f]"
              aria-label="حساب من"
            >
              {initials(user.first_name, user.last_name)}
            </Link>
          ) : mounted ? (
            <ButtonLink href="/app/onboarding" variant="outline" size="sm" className="hidden md:inline-flex">
              <UserRound className="h-4 w-4" />
              شروع
            </ButtonLink>
          ) : (
            <span className="hidden h-9 w-20 rounded-xl bg-surface-2 md:block" />
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink lg:hidden"
            aria-label="باز کردن منو"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <button
            type="button"
            aria-label="بستن منو"
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col border-l border-line bg-canvas p-6 shadow-lift">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-10 w-10 place-items-center rounded-xl border border-line"
                aria-label="بستن"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-8 flex flex-col gap-1">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-2xl px-4 py-3.5 text-[15px] font-medium transition",
                    pathname === item.href
                      ? "bg-brand/10 text-brand-strong"
                      : "text-ink hover:bg-surface-2",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="mt-auto space-y-3 border-t border-line pt-6">
              <ButtonLink href="/app/reports/new" className="w-full">
                <Plus className="h-4 w-4" />
                ثبت نذری جدید
              </ButtonLink>
              <div className="flex items-center justify-between rounded-2xl border border-line px-4 py-2.5">
                <span className="text-sm text-muted">حالت نمایش</span>
                <ThemeToggle />
              </div>
              <p className="text-center text-[10px] text-muted">made by Amiraligrr · founder@yourlifeos.ir</p>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
