import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { USE_CASES } from "@/lib/useCases";

const FEATURES = ["poster", "tv", "team", "places", "noApp", "openSource"] as const;
export const HOME_FAQ_KEYS = ["install", "closed", "pause", "data", "start"] as const;

/** What a business gets, in concrete terms, and the questions owners actually ask. */
export async function ForBusiness() {
  const t = await getTranslations("home");
  const tu = await getTranslations("useCases");
  return (
    <section id="business" className="relative mx-auto w-full max-w-5xl px-5 py-24" aria-labelledby="business-title">
      <div className="reveal max-w-2xl">
        <p className="font-mono text-sm text-accent">{t("bizEyebrow")}</p>
        <h2
          id="business-title"
          className="mt-4 text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance"
        >
          {t("bizTitle")}
        </h2>
      </div>
      <ol className="biz-list mt-12 grid gap-px overflow-hidden rounded-[var(--radius-lg)] bg-hairline md:grid-cols-2">
        {FEATURES.map((key, i) => (
          <li key={key} className="biz-item reveal" style={{ "--i": i } as React.CSSProperties}>
            <span className="font-mono text-xs text-fg-muted">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em]">{t(`biz.${key}.title`)}</h3>
            <p className="mt-2 text-fg-muted">{t(`biz.${key}.body`)}</p>
          </li>
        ))}
      </ol>

      <div className="reveal mt-12 rounded-[var(--radius-lg)] bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">{t("useCasesEyebrow")}</p>
            <p className="mt-1 text-lg font-semibold tracking-[-0.02em]">{t("useCasesTitle")}</p>
          </div>
          <Link href="/for" className="text-sm font-semibold text-accent underline underline-offset-4">
            {t("useCasesLink")} →
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {USE_CASES.map((item) => (
            <Link key={item.slug} href={`/for/${item.slug}`} className="btn btn-quiet min-h-10 px-4 text-sm">
              {tu(`${item.slug}.name`)}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-24 grid gap-10 md:grid-cols-[0.8fr_1.2fr]">
        <h2 className="reveal text-[clamp(1.75rem,3.5vw,2.5rem)] leading-[1.08] font-semibold tracking-[-0.03em]">
          {t("faqTitle")}
        </h2>
        <div className="reveal divide-y divide-hairline border-y border-hairline">
          {HOME_FAQ_KEYS.map((key) => (
            <details key={key} className="faq group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-medium">
                {t(`faq.${key}.q`)}
                <span className="faq-plus" aria-hidden />
              </summary>
              <p className="pr-10 pb-5 text-fg-muted">{t(`faq.${key}.a`)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
