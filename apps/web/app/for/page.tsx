import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata, safeJsonLd } from "@/lib/seo";
import { USE_CASES } from "@/lib/useCases";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("useCases");
  const locale = await getLocale();
  return pageMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/for",
    locale,
  });
}

export default async function UseCasesPage() {
  const t = await getTranslations("useCases");
  const nav = await getTranslations("nav");

  const jsonLd = safeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: t("title"),
        description: t("lead"),
        url: absoluteUrl("/for"),
      },
      breadcrumbJsonLd([
        { name: "Waitless", path: "/" },
        { name: nav("useCases"), path: "/for" },
      ]),
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Header />
      <main className="mx-auto w-full max-w-5xl px-5 pb-24 pt-10 md:pt-16">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm text-fg-muted underline underline-offset-4">
          {t("backHome")}
        </Link>

        <p className="mt-4 font-mono text-xs uppercase tracking-[0.16em] text-accent">{t("eyebrow")}</p>
        <h1 className="mt-3 max-w-[18ch] text-balance text-[clamp(2.5rem,6vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
          {t("title")}
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-fg-muted">{t("lead")}</p>

        <div className="stagger mt-12 grid gap-4 md:grid-cols-2" style={{ "--delay": "150ms" } as React.CSSProperties}>
          {USE_CASES.map((item, i) => (
            <article
              key={item.slug}
              className="card-lift flex flex-col justify-between rounded-[var(--radius-lg)] bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]"
              style={{ "--i": i } as React.CSSProperties}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                    {t(`${item.slug}.name`)}
                  </span>
                  <span className="rounded bg-bg px-2.5 py-1 font-mono text-xs font-medium text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
                    {item.sampleNumber}
                  </span>
                </div>
                <h2 className="mt-4 text-2xl font-semibold tracking-[-0.025em]">
                  {t(`${item.slug}.title`)}
                </h2>
                <p className="mt-3 leading-relaxed text-fg-muted">
                  {t(`${item.slug}.cardSummary`)}
                </p>
              </div>
              <Link
                href={`/for/${item.slug}`}
                className="mt-6 inline-flex min-h-11 items-center self-start text-sm font-semibold text-accent underline underline-offset-4"
              >
                {t("readGuide")} →
              </Link>
            </article>
          ))}
        </div>

        <section className="mt-16 rounded-[var(--radius-lg)] bg-surface p-8 text-center shadow-[inset_0_0_0_1px_var(--hairline)]">
          <h2 className="mx-auto max-w-[20ch] text-3xl font-semibold tracking-[-0.03em]">{t("ctaTitle")}</h2>
          <p className="mx-auto mt-3 max-w-[50ch] text-fg-muted">{t("ctaBody")}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/new" className="btn btn-primary">
              {t("ctaCreate")} <span className="arrow" aria-hidden>→</span>
            </Link>
            <Link href="/join/DEMO42" className="btn btn-quiet">
              {t("ctaDemo")}
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
