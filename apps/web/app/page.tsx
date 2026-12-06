import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { Ticket } from "@/components/Ticket";

const DEMO_CODE = "DEMO42";

export default async function Home() {
  const t = await getTranslations("home");
  const tt = await getTranslations("ticket");
  const steps = [1, 2, 3] as const;
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-5xl px-5 pb-20">
        <section className="grid items-center gap-12 pt-10 md:grid-cols-[1.1fr_0.9fr] md:pt-20">
          <div>
            <p className="font-mono text-sm text-fg-muted">{t("eyebrow")}</p>
            <h1 className="mt-4 text-[clamp(2.5rem,6vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              {t("title")}
            </h1>
            <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-fg-muted">{t("lead")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/join/${DEMO_CODE}`} className="btn btn-primary">
                {t("tryDemo")}
              </Link>
              <Link href="/new" className="btn btn-quiet">
                {t("create")}
              </Link>
            </div>
            <p className="mt-4 text-sm text-fg-muted">{t("demoNote")}</p>
          </div>
          <div className="mx-auto w-full max-w-sm rotate-[-2deg]">
            <Ticket number="A042" state="waiting" top={tt("yourTicket")} ahead={3} bottom={<span>{tt("aheadLabel")}</span>} />
          </div>
        </section>

        <section className="mt-28" aria-labelledby="how">
          <h2 id="how" className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.025em]">
            {t("howTitle")}
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <li key={step} className="rounded-lg bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]">
                <span className="font-display text-5xl font-bold text-accent">{step}</span>
                <h3 className="mt-4 text-lg font-semibold">{t(`step${step}Title`)}</h3>
                <p className="mt-2 text-fg-muted">{t(`step${step}Body`)}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 px-5 pb-10 text-sm text-fg-muted">
        <p>{t("footer")}</p>
        <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/docs">
          {t("engineering")}
        </Link>
        <a
          className="inline-flex min-h-11 items-center underline underline-offset-4"
          href="https://github.com/GuilhermeEsdras/waitless"
        >
          GitHub
        </a>
      </footer>
    </>
  );
}
