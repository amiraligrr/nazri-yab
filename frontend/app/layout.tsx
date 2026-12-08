import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const title = "نذری‌یاب | نذری نزدیک تو، با کمک مردم";
const description =
  "نذری‌یاب پلتفرم مردمی پیدا کردن نذری، موکب و ایستگاه صلواتی نزدیک شماست. روی نقشه ببین، گزارش ثبت کن و به دیگران کمک کن.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s | نذری‌یاب",
  },
  description,
  applicationName: "نذری‌یاب",
  keywords: ["نذری", "نذری‌یاب", "موکب", "ایستگاه صلواتی", "غذای نذری", "پیدا کردن نذری"],
  authors: [{ name: "Amiraligrr", url: "https://github.com/amiraligrr" }],
  creator: "Amiraligrr",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "نذری‌یاب",
    title,
    description,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6ee" },
    { media: "(prefers-color-scheme: dark)", color: "#090f0e" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

const themeScript = `
(function(){
  try {
    var stored = localStorage.getItem('nazri-theme');
    var dark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/Vazirmatn.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "نذری‌یاب",
              url: siteUrl,
              description,
              inLanguage: "fa-IR",
              creator: {
                "@type": "Person",
                name: "Amiraligrr",
                url: "https://github.com/amiraligrr",
                email: "founder@yourlifeos.ir",
              },
            }),
          }}
        />
      </head>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
