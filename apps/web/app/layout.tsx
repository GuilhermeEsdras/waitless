import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Big_Shoulders, Geist_Mono, Instrument_Sans } from "next/font/google";
import { WakeBanner } from "@/components/molecules/WakeBanner";
import { ActiveTicketDock } from "@/components/organisms/site/ActiveTicketDock";
import { NavigationProgress } from "@/components/runtime/NavigationProgress";
import { PageVisitTracker } from "@/components/runtime/PageVisitTracker";
import { ServiceWorker } from "@/components/runtime/ServiceWorker";
import { SITE_ORIGIN, absoluteUrl } from "@/lib/seo";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";

// next/font downloads the fonts at build time and serves them from this site: no third-party requests.
// next/font has no metrics for Big Shoulders, so it cannot build a size-adjusted fallback; the
// numbers it sets have fixed boxes (tabular figures, set heights), so the swap does not shift layout.
const display = Big_Shoulders({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-display-face",
  adjustFontFallback: false,
});
const sans = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans-face" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono-face" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const locale = await getLocale();
  const image = { url: `/waitless/og.${locale}.png`, width: 1200, height: 630, alt: t("description") };
  return {
    metadataBase: new URL(SITE_ORIGIN),
    title: { default: t("title"), template: "%s | Waitless" },
    description: t("description"),
    applicationName: "Waitless",
    alternates: { canonical: absoluteUrl("/") },
    icons: {
      icon: [
        { url: "/waitless/favicon.svg", type: "image/svg+xml" },
        { url: "/waitless/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: { url: "/waitless/apple-touch-icon.png", sizes: "180x180" },
    },
    manifest: "/waitless/manifest.webmanifest",
    appleWebApp: { capable: true, title: "Waitless", statusBarStyle: "default" },
    openGraph: {
      type: "website",
      siteName: "Waitless",
      url: absoluteUrl("/"),
      title: t("title"),
      description: t("description"),
      locale: locale === "pt-BR" ? "pt_BR" : "en_US",
      images: [image],
    },
    twitter: { card: "summary_large_image", title: t("title"), description: t("description"), images: [image] },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f9fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1525" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    // The theme script sets data-theme on <html> before React hydrates, hence suppressHydrationWarning.
    <html lang={locale} className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <NextIntlClientProvider>
          <NavigationProgress />
          {children}
          <ActiveTicketDock />
          <WakeBanner />
          <PageVisitTracker />
          <ServiceWorker />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
