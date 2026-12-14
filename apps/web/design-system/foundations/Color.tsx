import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import tokens from "../../../../design/tokens.json";
import { contrast } from "../contrast";
import { roleColor, type RoleName, ThemeScope } from "../theme-scope";
import { Section, Sheet } from "./Sheet";

const ROLES = ["bg", "surface", "fg", "fgMuted", "hairline", "accent", "danger"] as const satisfies RoleName[];
type ColorName = keyof typeof tokens.color;
const NAMES = Object.keys(tokens.color) as ColorName[];
const onDark = (hex: string) => contrast(hex, tokens.color.white.value) >= 4.5;

/** One color. Press it to copy the value. */
function Swatch({ name }: { name: ColorName }) {
  const t = useTranslations("ds.color");
  const locale = useLocale();
  const [copied, setCopied] = useState(false);
  const { value } = tokens.color[name];
  const lift = name.endsWith("Lift");
  const ratio = contrast(value, lift ? tokens.color.ink.value : tokens.color.snow.value);
  return (
    <li data-big={name === "cobalt" || name === "ink"}>
      <button
        type="button"
        className="ds-swatch"
        style={{ background: value, color: onDark(value) ? tokens.color.white.value : tokens.color.ink.value }}
        aria-label={t("copy", { value })}
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1400);
        }}
      >
        <span>{copied ? "✓" : value}</span>
      </button>
      <p className="font-semibold">{name}</p>
      <p className="text-sm text-fg-muted">{t(`use.${name}`)}</p>
      {ratio >= 4.5 && (
        <p className="font-mono text-xs text-fg-muted">
          {t(lift ? "onInk" : "onSnow", { ratio: (Math.floor(ratio * 10) / 10).toLocaleString(locale) })}
        </p>
      )}
    </li>
  );
}

export function Color() {
  const t = useTranslations("ds.color");
  const th = useTranslations("ds.home");
  return (
    <Sheet title={t("title")} lead={t("lead")}>
      <Section title={t("palette")}>
        <ul className="ds-palette">
          {NAMES.map((name) => (
            <Swatch key={name} name={name} />
          ))}
        </ul>
      </Section>
      <Section title={t("roles")} lead={t("rolesLead")}>
        <div className="ds-roles">
          {(["light", "dark"] as const).map((theme) => (
            <ThemeScope key={theme} theme={theme} className="ds-roles-theme">
              <h3>{th(theme)}</h3>
              <ul>
                {ROLES.map((role) => (
                  <li key={role}>
                    <span style={{ background: roleColor(theme, role) }} aria-hidden />
                    {t(`role.${role}`)}
                    <code>{role}</code>
                  </li>
                ))}
              </ul>
            </ThemeScope>
          ))}
        </div>
      </Section>
    </Sheet>
  );
}
