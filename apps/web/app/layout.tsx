import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Geist_Mono, Instrument_Sans } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "./globals.css";

// next/font downloads the fonts at build time and serves them from this site: no third-party requests.
const display = Big_Shoulders({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display-face" });
const sans = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans-face" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono-face" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const locale = await getLocale();
  return {
    title: t("title"),
    description: t("description"),
    icons: { icon: "/waitless/favicon.svg", apple: "/waitless/icon.svg" },
    manifest: "/waitless/manifest.webmanifest",
    openGraph: { title: t("title"), description: t("description"), images: [`/waitless/og.${locale}.png`] },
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
    <html lang={locale} className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="antialiased">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
