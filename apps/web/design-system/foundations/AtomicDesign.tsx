import { useTranslations } from "next-intl";
import { Button } from "@/components/atoms/Button";
import { LineDots } from "@/components/atoms/LineDots";
import { Wordmark } from "@/components/atoms/Mark";
import { ThemeToggle } from "@/components/atoms/ThemeToggle";
import { Ticket } from "@/components/molecules/Ticket";
import { TicketSkeleton } from "@/components/templates/PageSkeletons";
import { LEVELS } from "../levels";
import { storyLink } from "../links";
import { Section, Sheet } from "./Sheet";

const CAN_USE = {
  atoms: "usesAtoms",
  molecules: "usesMolecules",
  organisms: "usesOrganisms",
  templates: "usesTemplates",
  pages: "usesPages",
} as const;

export function AtomicDesign() {
  const t = useTranslations("ds.atomic");
  const th = useTranslations("ds.home");
  const name = useTranslations("ds.sidebar");
  const ticket = (state: "waiting" | "called") => (
    <Ticket
      number="A042"
      state={state}
      top={th("ticketTop")}
      ahead={state === "waiting" ? 3 : undefined}
      bottom={state === "waiting" ? th("ticketAhead", { count: 3 }) : th("ticketCalled")}
    />
  );
  const pieces = {
    atoms: (
      <div className="flex flex-wrap items-center gap-8">
        <Wordmark />
        <ThemeToggle />
        <LineDots ahead={3} label="" />
        <Button variant="quiet">{th("call")}</Button>
      </div>
    ),
    molecules: <div className="w-64">{ticket("waiting")}</div>,
    organisms: (
      <div className="ds-mini-header">
        <Wordmark />
        <ThemeToggle />
      </div>
    ),
    templates: (
      <div className="w-64">
        <TicketSkeleton label="" />
      </div>
    ),
    pages: (
      <div className="ds-mini-phone">
        <Wordmark />
        {ticket("called")}
      </div>
    ),
  };
  return (
    <Sheet title={t("title")} lead={t("lead")}>
      <ol className="ds-ladder">
        {LEVELS.map(({ key, name: level, count, path }) => (
          <li key={key}>
            <a {...storyLink(path)}>{name(level)}</a>
            <p>{th(key)}</p>
            <dl>
              <div>
                <dt>{t("folder")}</dt>
                <dd>
                  <code>{key === "pages" ? "app" : `components/${key}`}</code>
                </dd>
              </div>
              <div>
                <dt>{t("uses")}</dt>
                <dd>{t(CAN_USE[key])}</dd>
              </div>
            </dl>
            <span className="ds-count">
              <b>{count}</b> {th(key === "pages" ? "screens" : "count", { count })}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-fg-muted">{t("enforced")}</p>
      <Section title={t("exampleTitle")} lead={t("exampleLead")}>
        <ol className="ds-apart">
          {LEVELS.map(({ key, name: level }) => (
            <li key={key}>
              <h3>{name(level)}</h3>
              <div aria-hidden inert>
                {pieces[key]}
              </div>
            </li>
          ))}
        </ol>
      </Section>
    </Sheet>
  );
}
