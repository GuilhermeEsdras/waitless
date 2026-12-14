import { useTranslations } from "next-intl";
import { Button } from "@/components/atoms/Button";
import { Wordmark } from "@/components/atoms/Mark";
import { Ticket } from "@/components/molecules/Ticket";
import { Stage } from "@/components/organisms/console/Stage";
import { JoinSkeleton } from "@/components/templates/PageSkeletons";
import { useExampleData } from "./example-data";
import { LEVELS } from "./levels";

/**
 * The cover image: the five levels stand in line, each taller than the one before, and the last is
 * being called. `pnpm cover` photographs it in each language.
 */
export function Cover() {
  const t = useTranslations("ds.home");
  const name = useTranslations("ds.sidebar");
  const { called } = useExampleData();
  const pieces = {
    atoms: <Button variant="quiet">{t("call")}</Button>,
    molecules: (
      <Ticket number="A042" state="waiting" top={t("ticketTop")} ahead={3} bottom={t("ticketAhead", { count: 3 })} />
    ),
    organisms: (
      <Stage current={called[0]} facts="" busyAction={null} onAct={() => {}}>
        <Button className="min-h-20 w-full text-2xl">{t("call")}</Button>
      </Stage>
    ),
    templates: <JoinSkeleton label="" />,
    pages: (
      <div className="ds-cover-phone on-flood">
        <Wordmark />
        <Ticket number="A042" state="called" top={t("ticketTop")} bottom={t("ticketCalled")} />
      </div>
    ),
  };
  return (
    <div className="ds-cover">
      <Wordmark className="ds-cover-brand" />
      <h1>{t("cover")}</h1>
      <p>{t("levelsTitle")}</p>
      <ol>
        {LEVELS.map(({ key, name: level }) => (
          <li key={key}>
            <div data-level={key} inert>
              {pieces[key]}
            </div>
            {name(level)}
          </li>
        ))}
      </ol>
    </div>
  );
}
