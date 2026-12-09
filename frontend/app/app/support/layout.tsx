import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "حمایت مالی از نذری‌یاب",
  description:
    "حمایت از نذری‌یاب با پرداخت درون‌برنامه‌ای مایکت یا بازار؛ شفاف، تأییدشده سمت سرور و بدون اولویت در نمایش نذری‌ها.",
  alternates: { canonical: "/app/support/" },
};

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
