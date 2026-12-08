import Link from "next/link";
import { Compass } from "lucide-react";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-3xl bg-brand/10 text-brand">
          <Compass className="h-8 w-8" />
        </span>
        <p className="mt-5 text-[11px] font-bold text-muted">۴۰۴</p>
        <h1 className="mt-1 text-2xl font-extrabold">این صفحه پیدا نشد</h1>
        <p className="mt-2 max-w-md text-sm leading-7 text-muted">
          شاید نشانی اشتباه باشد یا این نذری دیگر فعال نباشد. از نقشه شروع کن.
        </p>
        <div className="mt-6 flex gap-2">
          <ButtonLink href="/app/map">نقشه نذری‌ها</ButtonLink>
          <Link href="/" className="rounded-2xl border border-line px-5 py-3 text-sm font-semibold text-ink">
            صفحه اصلی
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
