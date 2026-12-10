import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  faqJsonLd,
  pageMetadata,
  safeJsonLd,
} from "@/lib/seo";
import { USE_CASES, getUseCase } from "@/lib/useCases";

const STEPS = ["1", "2", "3"] as const;
const FEATURES = ["1", "2", "3"] as const;
const FAQ_KEYS = ["1", "2", "3"] as const;

export function generateStaticParams() {
  return USE_CASES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const useCase = getUseCase(slug);
  if (!useCase) return {};
  const t = await getTranslations("useCases");
  const locale = await getLocale();
  return pageMetadata({
    title: t(`${useCase.slug}.metaTitle`),
    description: t(`${useCase.slug}.metaDescription`),
    path: `/for/${useCase.slug}`,
    locale,
  });
}

export default async function UseCaseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const useCase = getUseCase(slug);
  if (!useCase) {
    notFound();
  }

  const t = await getTranslations("useCases");
  const nav = await getTranslations("nav");
  const others = USE_CASES.filter((item) => item.slug !== useCase.slug);
  const faqItems = FAQ_KEYS.map((k) => ({
    q: t(`${useCase.slug}.faq.${k}.q`),
    a: t(`${useCase.slug}.faq.${k}.a`),
  }));

  const jsonLd = safeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: t(`${useCase.slug}.metaTitle`),
        description: t(`${useCase.slug}.metaDescription`),
        url: absoluteUrl(`/for/${useCase.slug}`),
      },
      breadcrumbJsonLd([
        { name: "Waitless", path: "/" },
        { name: nav("useCases"), path: "/for" },
        { name: t(`${useCase.slug}.name`), path: `/for/${useCase.slug}` },
      ]),
      faqJsonLd(faqItems),
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Header />
      <main className="mx-auto w-full max-w-5xl px-5 pb-24 pt-10 md:pt-14">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
          <Link href="/" className="underline underline-offset-4 hover:text-fg">
            Waitless
          </Link>
          <span aria-hidden>/</span>
          <Link href="/for" className="underline underline-offset-4 hover:text-fg">
            {nav("useCases")}
          </Link>
          <span aria-hidden>/</span>
          <span className="font-medium text-fg">{t(`${useCase.slug}.name`)}</span>
        </nav>

        <section className="mt-8 grid items-center gap-12 md:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
              {t(`${useCase.slug}.eyebrow`)}
            </p>
            <h1 className="mt-3 text-balance text-[clamp(2.4rem,5.5vw,4rem)] font-semibold leading-[1.03] tracking-[-0.035em]">
              {t(`${useCase.slug}.title`)}
            </h1>
            <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-fg-muted">
              {t(`${useCase.slug}.lead`)}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/new" className="btn btn-primary">
                {t("ctaCreate")} <span className="arrow" aria-hidden>→</span>
              </Link>
              <Link href="/join/DEMO42" className="btn btn-quiet">
                {t("ctaDemo")}
              </Link>
            </div>
          </div>

          <aside className="mx-auto w-full max-w-sm" aria-label={t(`${useCase.slug}.sampleQueue`)}>
            <div className="ticket p-7">
              <div className="flex items-center justify-between gap-2 text-xs text-fg-muted">
                <span className="font-mono uppercase tracking-[0.14em]">{t(`${useCase.slug}.sampleQueue`)}</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-accent">
                  <span className="live-dot" aria-hidden />
                  {t("sampleWaiting", { count: useCase.sampleAhead })}
                </span>
              </div>
              <div className="ticket-number mt-4 text-[5.25rem]">{useCase.sampleNumber}</div>
              <div className="ticket-perf my-5" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-fg-muted">{t("sampleDeskLabel")}</span>
                <span className="font-semibold">{t(`${useCase.slug}.sampleDesk`)}</span>
              </div>
            </div>
          </aside>
        </section>

        <section className="mt-20" aria-labelledby="how-title">
          <h2 id="how-title" className="text-[clamp(1.75rem,3.5vw,2.5rem)] font-semibold tracking-[-0.03em]">
            {t("howTitle")}
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((k, idx) => (
              <li
                key={k}
                className="rounded-[var(--radius-lg)] bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]"
              >
                <span className="font-mono text-xs text-accent">{String(idx + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em]">
                  {t(`${useCase.slug}.steps.${k}.title`)}
                </h3>
                <p className="mt-2 leading-relaxed text-fg-muted">
                  {t(`${useCase.slug}.steps.${k}.body`)}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-20" aria-labelledby="features-title">
          <h2 id="features-title" className="text-[clamp(1.75rem,3.5vw,2.5rem)] font-semibold tracking-[-0.03em]">
            {t("featuresTitle")}
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {FEATURES.map((k) => (
              <div
                key={k}
                className="rounded-[var(--radius-lg)] bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]"
              >
                <h3 className="text-lg font-semibold tracking-[-0.02em]">
                  {t(`${useCase.slug}.features.${k}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-muted">
                  {t(`${useCase.slug}.features.${k}.body`)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-20 grid gap-10 md:grid-cols-[0.8fr_1.2fr]" aria-labelledby="faq-title">
          <h2 id="faq-title" className="text-[clamp(1.75rem,3.5vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
            {t("faqTitle")}
          </h2>
          <div className="divide-y divide-hairline border-y border-hairline">
            {faqItems.map((item, idx) => (
              <details key={idx} className="faq group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-medium">
                  {item.q}
                  <span className="faq-plus" aria-hidden />
                </summary>
                <p className="pb-5 pr-10 text-fg-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-20 border-t border-hairline pt-12" aria-labelledby="other-title">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="other-title" className="text-xl font-semibold tracking-[-0.02em]">
              {t("otherTitle")}
            </h2>
            <Link href="/for" className="text-sm font-semibold text-accent underline underline-offset-4">
              {t("allLink")} →
            </Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {others.map((item) => (
              <Link
                key={item.slug}
                href={`/for/${item.slug}`}
                className="card-lift rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]"
              >
                <p className="font-mono text-xs text-accent">{t(`${item.slug}.name`)}</p>
                <p className="mt-2 text-sm font-medium">{t(`${item.slug}.title`)}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
