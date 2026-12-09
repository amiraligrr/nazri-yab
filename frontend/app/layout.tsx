import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const title = "نذری‌یاب | نذری نزدیک تو، با کمک مردم";
const description =
  "نذری‌یاب، سامانه مردمی پیدا کردن نذری نزدیک شماست؛ نقشه موکب‌ها، ایستگاه‌های صلواتی و محل‌های توزیع غذای نذری در تهران و سراسر ایران. گزارش‌ها بررسی‌شده و به‌روزند.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s | نذری‌یاب",
  },
  description,
  applicationName: "نذری‌یاب",
  keywords: [
    "نذری",
    "نذری‌یاب",
    "نذری نزدیک من",
    "پیدا کردن نذری",
    "نقشه نذری",
    "موکب",
    "ایستگاه صلواتی",
    "غذای نذری",
    "نذری امروز",
    "نذری تهران",
    "نذر",
    "سفره نذری",
  ],
  authors: [{ name: "Amiraligrr", url: "https://github.com/amiraligrr" }],
  creator: "Amiraligrr",
  alternates: {
    canonical: "/",
    languages: { "fa-IR": "/" },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    alternateLocale: "fa_IR",
    siteName: "نذری‌یاب",
    title,
    description,
    url: siteUrl,
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "نذری‌یاب — نذری نزدیک تو، با کمک مردم",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [`${siteUrl}/og-image.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  category: "food",
  formatDetection: { telephone: false, address: false, email: false },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/favicon.ico",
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
              "@type": "Organization",
              name: "نذری‌یاب",
              alternateName: "NazriYab",
              url: siteUrl,
              logo: `${siteUrl}/icons/icon-512.png`,
              image: `${siteUrl}/og-image.png`,
              email: "founder@yourlifeos.ir",
              founder: {
                "@type": "Person",
                name: "Amiraligrr",
                url: "https://github.com/amiraligrr",
              },
              sameAs: ["https://github.com/amiraligrr"],
              areaServed: { "@type": "Country", name: "ایران" },
              knowsLanguage: ["fa-IR"],
              description,
            }),
          }}
        />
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
              potentialAction: {
                "@type": "SearchAction",
                target: `${siteUrl}/app?q={search_term_string}`,
                "query-input": "required name=search_term_string",
              },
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
