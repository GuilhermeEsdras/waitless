import { useTranslations } from "next-intl";
import { Section, Sheet } from "./Sheet";

const LINES = [1, 2, 3, 4] as const;

export function Voice() {
  const t = useTranslations("ds.voice");
  return (
    <Sheet title={t("title")} lead={t("lead")}>
      <table className="ds-voice">
        <thead>
          <tr>
            <th scope="col">{t("say")}</th>
            <th scope="col">{t("avoid")}</th>
          </tr>
        </thead>
        <tbody>
          {LINES.map((n) => (
            <tr key={n}>
              <td>{t(`say${n}`)}</td>
              <td>{t(`avoid${n}`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Section title={t("rules")}>
        <ul className="ds-rules-list">
          {LINES.map((n) => (
            <li key={n}>{t(`rule${n}`)}</li>
          ))}
        </ul>
      </Section>
    </Sheet>
  );
}
