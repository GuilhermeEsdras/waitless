import { useTranslations } from "next-intl";
import tokens from "../../../../design/tokens.json";
import { Section, Sheet } from "./Sheet";

export function SpaceAndShape() {
  const t = useTranslations("ds.shape");
  return (
    <Sheet title={t("title")} lead={t("lead")}>
      <Section title={t("space")}>
        <ul className="ds-space">
          {tokens.space.scale.slice(1).map((size) => (
            <li key={size}>
              <code>{size}</code>
              <span style={{ width: size }} aria-hidden />
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t("radius")}>
        <ul className="ds-radii">
          {Object.entries(tokens.radius).map(([name, value]) => (
            <li key={name}>
              <span style={{ borderTopLeftRadius: value }} aria-hidden />
              <p>
                <b>{name}</b> <code>{value}</code>
              </p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t("depth")} lead={t("depthLead")}>
        <ul className="ds-depths">
          {Object.entries(tokens.shadow).map(([name, value]) => (
            <li key={name}>
              <span style={{ boxShadow: value }} data-lift={name === "lift"} aria-hidden />
              <code>shadow-{name}</code>
            </li>
          ))}
        </ul>
      </Section>
    </Sheet>
  );
}
