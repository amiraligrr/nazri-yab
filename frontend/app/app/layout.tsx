import { SiteHeader } from "@/components/shared/site-header";
import { BottomNav } from "@/components/shared/bottom-nav";
import { CreatorSignature } from "@/components/shared/creator-signature";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "نذری‌های نزدیک من",
  description:
    "فهرست نذری‌های فعال و تأییدشده بر اساس شهر، نوع غذا و فاصله. نذری نزدیک خود را پیدا کن و جزئیات موکب یا ایستگاه صلواتی را ببین.",
  alternates: { canonical: "/app/" },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader mode="app" />
      <main className="min-h-[70vh] pb-28 md:pb-10">{children}</main>
      <div className="container-page pb-28 md:pb-8">
        <CreatorSignature compact />
      </div>
      <BottomNav />
    </>
  );
}
