"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartHandshake, MapPinned, Plus, UserRound, UtensilsCrossed } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/app", label: "نذری‌ها", icon: UtensilsCrossed },
  { href: "/app/map", label: "نقشه", icon: MapPinned },
  { href: "/app/reports/new", label: "ثبت", icon: Plus, accent: true },
  { href: "/app/support", label: "حمایت", icon: HeartHandshake },
  { href: "/app/me", label: "حساب من", icon: UserRound },
];

export function BottomNav() {
  const pathname = usePathname();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    function onFocus(event: FocusEvent) {
      const target = event.target as HTMLElement | null;
      setKeyboardOpen(Boolean(target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)));
    }
    function onBlur() {
      setKeyboardOpen(false);
    }
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
    };
  }, []);

  return (
    <nav
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 transition-transform duration-300 md:hidden",
        keyboardOpen ? "translate-y-full" : "translate-y-0",
      )}
      aria-label="ناوبری موبایل"
    >
      <div className="mx-auto max-w-md px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <div className="glass flex items-center justify-between rounded-[1.4rem] px-2 py-1.5 shadow-lift">
          {items.map((item) => {
            const active =
              item.href === "/app"
                ? pathname === "/app"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            if (item.accent) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="relative -mt-6 grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-[0_14px_30px_-10px_rgb(var(--brand)/0.7)] transition active:scale-95 dark:text-[#06120f]"
                  aria-label="ثبت نذری جدید"
                >
                  <item.icon className="h-6 w-6" strokeWidth={2.2} />
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[9px] font-medium transition",
                  active ? "text-brand" : "text-muted hover:text-ink",
                )}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className={cn("h-[19px] w-[19px]", active && "drop-shadow-sm")} strokeWidth={active ? 2.3 : 1.8} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
