import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "نقشه نذری‌های فعال ایران",
  description:
    "نقشه تعاملی نذری‌یاب: موکب‌ها، ایستگاه‌های صلواتی و محل‌های توزیع غذای نذری را بر اساس شهر، فاصله و نوع غذا ببین.",
  alternates: { canonical: "/app/map/" },
};

export default function MapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
