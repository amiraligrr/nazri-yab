import { SiteHeader } from "@/components/shared/site-header";
import { BottomNav } from "@/components/shared/bottom-nav";
import { CreatorSignature } from "@/components/shared/creator-signature";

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
