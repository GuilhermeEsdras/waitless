import { useTranslations } from "next-intl";
import { useState } from "react";
import tokens from "../../../../design/tokens.json";
import { Button } from "@/components/atoms/Button";
import { PlayIcon } from "@/components/atoms/icons";
import { LineDots } from "@/components/atoms/LineDots";
import { Section, Sheet } from "./Sheet";

/** A curve as a drawing: time goes right, progress goes up. */
function Curve({ curve }: { curve: string }) {
  const [x1, y1, x2, y2] = /\((.*)\)/.exec(curve)![1].split(",").map(Number);
  return (
    <svg viewBox="-4 -4 108 108" className="ds-curve" aria-hidden>
      <path d="M0 100H100M0 100V0" stroke="var(--hairline)" strokeWidth="1.5" fill="none" />
      <path
        d={`M0 100C${x1 * 100} ${100 - y1 * 100} ${x2 * 100} ${100 - y2 * 100} 100 0`}
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

function Runner({ name }: { name: "easeOut" | "easeSpring" | "easeInOut" }) {
  const t = useTranslations("ds.motion");
  const [there, setThere] = useState(false);
  const curve = tokens.motion[name];
  return (
    <li>
      <Curve curve={curve} />
      <div className="grid min-w-0 gap-1">
        <h3>{t(name)}</h3>
        <code>{curve}</code>
        <span className="ds-track" data-there={there} aria-hidden>
          <span style={{ transitionTimingFunction: curve }}>
            <i />
          </span>
        </span>
      </div>
      <Button
        variant="quiet"
        size="sm"
        icon={<PlayIcon size={16} />}
        aria-label={`${t("play")}: ${t(name)}`}
        onClick={() => setThere(!there)}
      >
        {t("play")}
      </Button>
    </li>
  );
}

export function Motion() {
  const t = useTranslations("ds.motion");
  const th = useTranslations("ds.home");
  const [ahead, setAhead] = useState(6);
  return (
    <Sheet title={t("title")} lead={t("lead")}>
      <Section title={t("line")} lead={t("lineBody")}>
        <div className="ds-panel flex flex-wrap items-center justify-between gap-6">
          <LineDots ahead={ahead} label={th("lineLabel", { count: ahead })} />
          <Button variant="quiet" size="sm" onClick={() => setAhead(ahead === 0 ? 6 : ahead - 1)}>
            {ahead === 0 ? t("reset") : t("serve")}
          </Button>
        </div>
      </Section>
      <ul className="ds-curves">
        {(["easeOut", "easeSpring", "easeInOut"] as const).map((name) => (
          <Runner key={name} name={name} />
        ))}
      </ul>
      <Section title={t("durations")}>
        <dl className="ds-durations">
          {(["fast", "base", "slow"] as const).map((name) => (
            <div key={name}>
              <dt>{tokens.motion[name]}</dt>
              <dd>{t(name)}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </Sheet>
  );
}
