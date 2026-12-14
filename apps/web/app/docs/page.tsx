import { buttonClass } from "@/components/atoms/Button";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { PageShell } from "@/components/templates/PageShell";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata, safeJsonLd } from "@/lib/seo";

const repository = "https://github.com/GuilhermeEsdras/waitless";
const sections = [
  { id: "commands", source: "apps/api/src/main/java/tech/esdras/waitless/queueing" },
  { id: "events", source: "apps/api/src/main/java/tech/esdras/waitless/queueing/adapter/kafka" },
  { id: "realtime", source: "apps/api/src/main/kotlin/tech/esdras/waitless/realtime" },
  { id: "web", source: "apps/web" },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("engineering");
  const locale = await getLocale();
  return pageMetadata({ title: t("title"), description: t("lead"), path: "/docs", locale });
}

export default async function EngineeringDocs() {
  const t = await getTranslations("engineering");
  const nav = await getTranslations("nav");
  const jsonLd = safeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        headline: t("title"),
        description: t("lead"),
        url: absoluteUrl("/docs"),
      },
      breadcrumbJsonLd([
        { name: "Waitless", path: "/" },
        { name: nav("engineering"), path: "/docs" },
      ]),
    ],
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <PageShell className="pt-10 md:pt-16">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm text-fg-muted underline underline-offset-4">
          {t("back")}
        </Link>
        <h1 className="mt-4 text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.035em]">
          {t("title")}
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-fg-muted">{t("lead")}</p>

        <div className="stagger mt-10 grid gap-4 md:grid-cols-2" style={{ "--delay": "200ms" } as React.CSSProperties}>
          {sections.map(({ id, source }, i) => (
            <section
              key={id}
              aria-labelledby={id}
              className="card-lift flex flex-col rounded-lg bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]"
              style={{ "--i": i } as React.CSSProperties}
            >
              <h2 id={id} className="text-xl font-semibold">
                {t(`${id}.title`)}
              </h2>
              <p className="mt-3 mb-4 leading-relaxed text-fg-muted">{t(`${id}.body`)}</p>
              <a
                className="mt-auto inline-flex min-h-11 items-center self-start text-sm text-accent underline underline-offset-4"
                href={`${repository}/tree/main/${source}`}
              >
                {t(`${id}.source`)}
              </a>
            </section>
          ))}
        </div>

        <a
          className={buttonClass({ variant: "quiet", className: "mt-8" })}
          href={`${repository}/blob/main/docs/en/ARCHITECTURE.md`}
        >
          {t("architecture")}
        </a>
      </PageShell>
    </>
  );
}
