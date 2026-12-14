import { getTranslations } from "next-intl/server";
import { QRCodeSVG } from "qrcode.react";
import { Mark } from "@/components/atoms/Mark";

export type FeatureKey = "poster" | "tv" | "team" | "places" | "noApp" | "openSource";

const row = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** A small drawing of each feature, made from the product's own parts and words. */
export async function FeaturePreview({ feature }: { feature: FeatureKey }) {
  const t = await getTranslations("home");
  const names = t.raw("trioNames") as string[];

  if (feature === "poster") {
    const tp = await getTranslations("poster");
    return (
      <div className="fp-piece w-44 -rotate-3 rounded-md bg-white p-5 text-ink shadow-(--shadow-ticket)">
        <p className="text-[0.95rem] leading-tight font-semibold tracking-[-0.02em]">{tp("headline")}</p>
        <QRCodeSVG
          value="https://lab.esdras.tech/waitless/join/DEMO42"
          size={136}
          marginSize={0}
          className="mt-4 h-auto w-full"
        />
        <p className="mt-3 text-center text-xs font-medium">{tp("scan")}</p>
      </div>
    );
  }

  if (feature === "tv") {
    const td = await getTranslations("display");
    return (
      <div className="fp-piece w-72 max-w-full">
        <div className="rounded-lg bg-(--stub-bg) p-6 text-snow shadow-(--shadow-lift) ring-1 ring-white/10">
          <p className="text-sm text-snow/70">
            {td("nowServing")} · {t("demoDesk")}
          </p>
          <p className="ticket-number mt-2 text-8xl">A042</p>
          <p className="mt-4 text-sm text-snow/70">
            {td("next")} <span className="ml-2 font-display text-lg font-bold text-snow">A043 A044 A045</span>
          </p>
        </div>
        <div className="mx-auto h-5 w-16 bg-(--stub-bg) opacity-80" />
        <div className="mx-auto h-1.5 w-32 rounded-full bg-(--stub-bg) opacity-80" />
      </div>
    );
  }

  if (feature === "team") {
    const tr = await getTranslations("places");
    return (
      <ul className="grid w-72 max-w-full gap-2">
        {(["OWNER", "MANAGER", "STAFF"] as const).map((role, i) => (
          <li
            key={role}
            className="fp-piece flex items-center gap-3 rounded-md bg-surface p-3 shadow-(--shadow-ticket)"
            style={row(i)}
          >
            <span className="grid size-10 place-items-center rounded-full bg-(--stub-bg) font-semibold text-snow">
              {names[i].charAt(0)}
            </span>
            <span className="flex-1 font-medium">{names[i]}</span>
            <span className="text-sm text-fg-muted">{tr(`role${role}`)}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (feature === "places") {
    const labels = t.raw("places") as string[];
    return (
      <ul className="grid w-72 max-w-full gap-3">
        {[5, 2, 8].map((waiting, i) => (
          <li
            key={waiting}
            className="fp-piece flex overflow-hidden rounded-md bg-surface shadow-(--shadow-ticket)"
            style={row(i)}
          >
            <span className="ticket-number grid w-14 place-items-center bg-(--stub-bg) py-4 text-3xl text-snow">
              {"ABC".charAt(i)}
            </span>
            <span className="flex flex-1 items-center justify-between gap-3 px-4">
              <span className="font-medium">{labels[i]}</span>
              <span className="font-display text-2xl font-bold tabular-nums">{waiting}</span>
            </span>
          </li>
        ))}
      </ul>
    );
  }

  if (feature === "noApp") {
    const tt = await getTranslations("ticket");
    return (
      <div className="fp-piece w-44 rounded-[1.75rem] bg-(--stub-bg) p-2 shadow-(--shadow-lift)">
        <div className="overflow-hidden rounded-[1.3rem] bg-bg p-3 pb-10">
          <div className="mx-auto h-1.5 w-12 rounded-full bg-fg/20" />
          <div className="mt-6 rounded-md bg-surface p-4 shadow-(--shadow-ticket)">
            <p className="text-xs text-fg-muted">{tt("yourTicket")}</p>
            <p className="ticket-number mt-1 text-5xl">A042</p>
            <p className="mt-3 border-t-2 border-dashed border-hairline pt-3 text-sm font-medium">{tt("next")}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fp-piece w-72 max-w-full rounded-lg bg-(--stub-bg) p-5 font-mono text-[0.8125rem] leading-7 text-snow shadow-(--shadow-lift)">
      <Mark className="mb-3 size-7" label="" />
      <p>
        <span className="text-snow/50">$</span> git clone
      </p>
      <p className="truncate text-snow/70">GuilhermeEsdras/waitless</p>
      <p className="mt-2">
        <span className="text-snow/50">$</span> cat LICENSE
      </p>
      <p className="text-snow/70">MIT License</p>
    </div>
  );
}
