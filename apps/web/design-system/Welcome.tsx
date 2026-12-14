import { useTranslations } from "next-intl";
import { Button, buttonClass } from "@/components/atoms/Button";
import { LineDots } from "@/components/atoms/LineDots";
import { Mark } from "@/components/atoms/Mark";
import { Ticket } from "@/components/molecules/Ticket";
import { WeekChart } from "@/components/organisms/places/WeekChart";
import { JoinSkeleton } from "@/components/templates/PageSkeletons";
import { week } from "./example-data";
import { LEVELS } from "./levels";
import { REPOSITORY, storyLink } from "./links";
import { LiveTicket } from "./LiveTicket";
import { PreferenceControls } from "./PreferenceControls";
import { ThemeScope } from "./theme-scope";

/** One real example of each level. The text beside it says what the level is. */
function Specimen({ level }: { level: (typeof LEVELS)[number]["key"] }) {
  const t = useTranslations("ds.home");
  switch (level) {
    case "atoms":
      return (
        <div className="grid justify-items-center gap-4">
          <Mark className="size-12" label="" />
          <LineDots ahead={3} label="" />
          <Button size="xs" tabIndex={-1}>
            {t("call")}
          </Button>
        </div>
      );
    case "molecules":
      return (
        <div className="ds-zoom-ticket">
          <Ticket
            number="A042"
            state="waiting"
            top={t("ticketTop")}
            ahead={3}
            bottom={t("ticketAhead", { count: 3 })}
          />
        </div>
      );
    case "organisms":
      return (
        <div className="ds-zoom-chart">
          <WeekChart days={week} />
        </div>
      );
    case "templates":
      return (
        <div className="ds-zoom-page">
          <JoinSkeleton label="" />
        </div>
      );
    case "pages":
      return (
        <div className="ds-zoom-phone">
          <Ticket number="A042" state="called" top={t("ticketTop")} bottom={t("ticketCalled")} />
        </div>
      );
  }
}

function Proof() {
  const t = useTranslations("ds.home");
  return (
    <Ticket number="A042" state="waiting" top={t("ticketTop")} ahead={3} bottom={t("ticketAhead", { count: 3 })} />
  );
}

/** The front door of the design system. */
export function Welcome() {
  const t = useTranslations("ds.home");
  const name = useTranslations("ds.sidebar");
  return (
    <main className="ds-home">
      <section className="ds-hero">
        <div className="stagger grid justify-items-start gap-6">
          <Mark className="size-20" label="" animated />
          <h1>{t("title")}</h1>
          <p className="ds-lead">{t("lead")}</p>
          <PreferenceControls />
          <div className="mt-2 flex flex-wrap gap-3">
            <a className={buttonClass()} {...storyLink("docs/atoms-button--docs")}>
              {t("browse")}{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
            </a>
            <a className={buttonClass({ variant: "quiet" })} href={REPOSITORY} target="_blank" rel="noreferrer">
              {t("code")}
            </a>
          </div>
        </div>
        <LiveTicket />
      </section>

      <section className="ds-section" aria-labelledby="levels">
        <div className="ds-section-head">
          <h2 id="levels">{t("levelsTitle")}</h2>
          <p>{t("levelsLead")}</p>
        </div>
        <ol className="ds-levels">
          {LEVELS.map(({ key, name: level, count, path }) => (
            <li key={key}>
              <a {...storyLink(path)}>
                <span className="ds-specimen" data-level={key} aria-hidden inert>
                  <Specimen level={key} />
                </span>
                <span className="ds-level-text">
                  <strong>{name(level)}</strong>
                  <span className="grid grid-rows-[1fr_auto] gap-4">
                    <span className="text-sm text-fg-muted">{t(key)}</span>
                    <span className="ds-count">
                      <b>{count}</b> {t(key === "pages" ? "screens" : "count", { count })}
                    </span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="ds-section" aria-labelledby="rules">
        <div className="ds-section-head">
          <h2 id="rules">{t("rulesTitle")}</h2>
        </div>
        <dl className="ds-rules">
          {([1, 2, 3, 4] as const).map((n) => (
            <div key={n}>
              <dt>{t(`rule${n}`)}</dt>
              <dd>{t(`rule${n}Body`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="ds-section" aria-labelledby="tests">
        <div className="ds-section-head">
          <h2 id="tests">{t("testsTitle")}</h2>
          <p>{t("testsBody")}</p>
        </div>
        <div className="ds-proof" aria-hidden inert>
          {(["en", "pt-BR"] as const).flatMap((locale) =>
            (["light", "dark"] as const).map((theme) => (
              <ThemeScope key={`${locale}-${theme}`} theme={theme} locale={locale}>
                <Proof />
              </ThemeScope>
            )),
          )}
        </div>
      </section>
    </main>
  );
}
