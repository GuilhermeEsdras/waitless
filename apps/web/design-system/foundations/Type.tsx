import { useTranslations } from "next-intl";
import tokens from "../../../../design/tokens.json";
import { Section, Sheet } from "./Sheet";

const NUMBERS: Record<string, string> = { ticket: "A042", board: "A042", code: "BRB7K2" };

export function Type() {
  const t = useTranslations("ds.type");
  return (
    <Sheet title={t("title")} lead={t("lead")}>
      <ul className="ds-faces">
        {(["display", "sans", "mono"] as const).map((font) => (
          <li key={font} data-font={font}>
            <p className="ds-glyph" aria-hidden>
              {font === "display" ? "042" : font === "sans" ? "Ag" : "{ }"}
            </p>
            <div>
              <h2>{tokens.font[font].family}</h2>
              <p className="text-fg-muted">{t(font)}</p>
              <p className="font-mono text-xs text-fg-muted">{tokens.font[font].weights.join(" · ")}</p>
            </div>
          </li>
        ))}
      </ul>
      <Section title={t("scale")}>
        <ul className="ds-scale">
          {Object.entries(tokens.type).map(([name, style]) => (
            <li key={name}>
              <p className="font-mono text-xs text-fg-muted">
                {name}
                <br />
                {style.size}
              </p>
              <p
                className="min-w-0 overflow-hidden"
                style={{
                  // The two giant sizes are capped so the list stays readable.
                  fontSize: style.font === "display" ? "clamp(4rem, 12vw, 8rem)" : style.size,
                  lineHeight: style.leading,
                  letterSpacing: "tracking" in style ? style.tracking : undefined,
                  fontFamily: `var(--font-${style.font})`,
                  fontWeight: "weight" in style ? style.weight : style.font === "display" ? 800 : undefined,
                }}
              >
                {NUMBERS[name] ?? t("sample")}
              </p>
            </li>
          ))}
        </ul>
      </Section>
    </Sheet>
  );
}
