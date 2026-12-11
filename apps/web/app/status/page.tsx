import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { StatusView } from "@/components/StatusView";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata, safeJsonLd } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("status");
  const locale = await getLocale();
  return pageMetadata({ title: t("title"), description: t("lead"), path: "/status", locale });
}

export default async function StatusPage() {
  const t = await getTranslations("status");
  const nav = await getTranslations("nav");
  const jsonLd = safeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: t("title"),
        description: t("lead"),
        url: absoluteUrl("/status"),
      },
      breadcrumbJsonLd([
        { name: "Waitless", path: "/" },
        { name: nav("status"), path: "/status" },
      ]),
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Header />
      <main className="mx-auto w-full max-w-5xl px-5 pb-20 pt-10 md:pt-16">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm text-fg-muted underline underline-offset-4">
          {t("back")}
        </Link>
        <h1 className="mt-4 text-[clamp(2.5rem,6vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
          {t("title")}
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-fg-muted">{t("lead")}</p>
        <StatusView />
      </main>
    </>
  );
}
