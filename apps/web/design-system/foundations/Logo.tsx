import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Mark, Wordmark } from "@/components/atoms/Mark";
import { ThemeScope } from "../theme-scope";
import { Section, Sheet } from "./Sheet";

export function Logo() {
  const t = useTranslations("ds.logo");
  const [draws, setDraws] = useState(0);
  return (
    <Sheet title={t("title")} lead={t("lead")}>
      <div className="ds-logo-stage">
        <Mark key={draws} className="size-[clamp(9rem,26vw,16rem)]" animated />
        <Button variant="quiet" size="sm" onClick={() => setDraws(draws + 1)}>
          {t("play")}
        </Button>
      </div>
      <div className="ds-logo-grounds">
        {(["light", "dark"] as const).map((theme) => (
          <ThemeScope key={theme} theme={theme}>
            <span className="scale-150">
              <Wordmark />
            </span>
          </ThemeScope>
        ))}
      </div>
      <Section title={t("space")} lead={t("spaceBody")}>
        <div className="ds-clear">
          <span>
            <Mark className="size-40" label="" />
          </span>
        </div>
      </Section>
      <Section title={t("size")} lead={t("sizeBody")}>
        <div className="flex items-end gap-8">
          {[96, 48, 24].map((size) => (
            <span key={size} className="grid justify-items-center gap-3">
              <span style={{ width: size, height: size }}>
                <Mark className="size-full" label="" />
              </span>
              <code>{size}</code>
            </span>
          ))}
        </div>
      </Section>
      <Section title={t("dots")}>
        <ul className="ds-donts">
          {([1, 2, 3] as const).map((n) => (
            <li key={n}>
              <span data-dont={n} aria-hidden>
                <Mark className="size-20" label="" />
              </span>
              {t(`dont${n}`)}
            </li>
          ))}
        </ul>
      </Section>
    </Sheet>
  );
}
