import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { ButtonLink } from "@/components/atoms/Button";
import { Mark } from "@/components/atoms/Mark";
import { HomeGate } from "@/components/templates/home/HomeGate";
import { ForBusiness, HOME_FAQ_KEYS } from "@/components/organisms/landing/ForBusiness";
import { HeroTicket } from "@/components/organisms/landing/HeroTicket";
import { HowItWorks } from "@/components/organisms/landing/HowItWorks";
import { LandingScene } from "@/components/organisms/landing/LandingScene";
import { LineStory } from "@/components/organisms/landing/LineStory";
import { LiveDemo } from "@/components/organisms/landing/LiveDemo";
import { Magnetic } from "@/components/organisms/landing/Magnetic";
import { Screens } from "@/components/organisms/landing/Screens";
import { Spotlight } from "@/components/organisms/landing/Spotlight";
import { Header } from "@/components/organisms/site/Header";
import { absoluteUrl, faqJsonLd, safeJsonLd } from "@/lib/seo";

const DEMO_CODE = "DEMO42";

/** Splits a headline into words that rise one after the other (see .rise-words in motion.css). */
function RisingWords({ text, offset = 0 }: { text: string; offset?: number }) {
  return text.split(" ").map((word, i) => (
    <span key={i}>
      <span className="w">
        <span style={{ "--i": i + offset } as React.CSSProperties}>{word}</span>
      </span>{" "}
    </span>
  ));
}

export default async function Home() {
  const t = await getTranslations("home");
  const meta = await getTranslations("meta");
  const nav = await getTranslations("nav");
  const places = t.raw("places") as string[];
  const faqItems = HOME_FAQ_KEYS.map((key) => ({ q: t(`faq.${key}.q`), a: t(`faq.${key}.a`) }));
  const jsonLd = safeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "Waitless",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, iOS, Android",
        description: meta("description"),
        url: absoluteUrl("/"),
        inLanguage: ["en", "pt-BR"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      faqJsonLd(faqItems),
    ],
  });
  const sections = [
    { id: "story", label: nav("story") },
    { id: "how-it-works", label: nav("how") },
    { id: "screens", label: nav("screens") },
    { id: "live", label: nav("live") },
    { id: "business", label: nav("business") },
    { id: "start", label: nav("start") },
  ];

  return (
    <HomeGate>
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        <Header sections={sections} />
        <main className="overflow-x-clip">
          <section id="top" className="relative isolate">
            <div className="aurora" aria-hidden />
            <div className="dot-grid absolute inset-0 -z-10 opacity-70" aria-hidden />
            <Spotlight />
            <LandingScene />
            <div className="mx-auto grid w-full max-w-5xl items-center gap-14 px-5 pt-12 pb-20 md:min-h-[calc(100dvh-5rem)] md:grid-cols-[1.1fr_0.9fr] md:pt-6">
              <div data-scene-quiet>
                <p className="stagger font-mono text-sm text-fg-muted">
                  <span className="inline-flex items-center gap-2 rounded-full bg-surface/70 px-3 py-1 shadow-[inset_0_0_0_1px_var(--hairline)] backdrop-blur">
                    <span className="live-dot text-accent" aria-hidden />
                    {t("eyebrow")}
                  </span>
                </p>
                <h1 className="rise-words mt-5 text-[clamp(2.75rem,6.4vw,4.75rem)] leading-[1.0] font-semibold tracking-[-0.04em] text-balance">
                  <RisingWords text={t("title")} />
                </h1>
                <div className="stagger" style={{ "--delay": "450ms" } as React.CSSProperties}>
                  <p
                    className="mt-6 max-w-[50ch] text-lg leading-relaxed text-fg-muted"
                    style={{ "--i": 0 } as React.CSSProperties}
                  >
                    {t("lead")}
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3" style={{ "--i": 1 } as React.CSSProperties}>
                    <Magnetic>
                      <ButtonLink href={`/join/${DEMO_CODE}`}>
                        {t("tryDemo")}{" "}
                        <span className="arrow" aria-hidden>
                          →
                        </span>
                      </ButtonLink>
                    </Magnetic>
                    <ButtonLink href="/new" variant="quiet">
                      {t("create")}
                    </ButtonLink>
                  </div>
                  <p className="mt-4 text-sm text-fg-muted" style={{ "--i": 2 } as React.CSSProperties}>
                    {t("demoNote")}
                  </p>
                </div>
              </div>
              <HeroTicket />
            </div>
          </section>

          <div
            className="marquee border-y border-hairline py-5 text-xl font-semibold tracking-[-0.02em] text-fg-muted"
            aria-label={places.join(", ")}
          >
            {[0, 1].map((copy) => (
              <ul key={copy} className="marquee-track" aria-hidden>
                {places.map((place) => (
                  <li key={place} className="flex items-center gap-12 whitespace-nowrap">
                    {place}
                    <Mark className="size-5 text-fg/30" label="" />
                  </li>
                ))}
              </ul>
            ))}
          </div>

          <LineStory />
          <HowItWorks />
          <Screens />
          <LiveDemo code={DEMO_CODE} />
          <ForBusiness />

          <section id="start" className="reveal relative isolate mx-auto w-full max-w-5xl px-5 pt-10 pb-16 text-center">
            <h2 className="mx-auto max-w-[16ch] text-[clamp(2.25rem,5.5vw,4rem)] leading-[1.02] font-semibold tracking-[-0.04em]">
              {t("closingTitle")}
            </h2>
            <p className="mx-auto mt-5 max-w-[46ch] text-lg text-fg-muted">{t("closingBody")}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/new">
                {t("create")}{" "}
                <span className="arrow" aria-hidden>
                  →
                </span>
              </ButtonLink>
              <ButtonLink href={`/join/${DEMO_CODE}`} variant="quiet">
                {t("tryDemo")}
              </ButtonLink>
            </div>
          </section>
        </main>

        <footer className="relative mx-auto w-full max-w-5xl overflow-hidden px-5 pb-10">
          <p
            className="reveal text-center text-[clamp(4.5rem,21vw,15rem)] leading-[0.8] font-semibold tracking-[-0.06em] text-fg/[0.06] select-none"
            aria-hidden
          >
            waitless
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 text-sm text-fg-muted">
            <p>{t("footer")}</p>
            <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/for">
              {t("useCasesLink")}
            </Link>
            <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/docs">
              {t("engineering")}
            </Link>
            <a
              className="inline-flex min-h-11 items-center underline underline-offset-4"
              href="https://github.com/GuilhermeEsdras/waitless"
            >
              GitHub
            </a>
          </div>
        </footer>
      </>
    </HomeGate>
  );
}
