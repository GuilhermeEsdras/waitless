"use client";

import { useLocale, useTranslations } from "next-intl";
import { Tooltip } from "@/components/atoms/Tooltip";
import type { DaySummary } from "@/lib/api";

/** People served on each of the last days. One series, every bar labelled, today in the accent color. */
export function WeekChart({ days }: { days: DaySummary[] }) {
  const t = useTranslations("places");
  const locale = useLocale();
  const peak = Math.max(1, ...days.map((d) => d.served));
  const served = days.reduce((sum, d) => sum + d.served, 0);
  const missed = days.reduce((sum, d) => sum + d.noShow, 0);
  // The API sends a plain calendar date; noon keeps it on that date in every time zone.
  const at = (day: string) => new Date(`${day}T12:00:00`);

  return (
    <section aria-labelledby="week-title" className="panel p-5">
      <h2 id="week-title" className="text-lg font-semibold tracking-[-0.02em]">
        {t("weekTitle")}
      </h2>
      <p className="mt-1 text-sm text-fg-muted tabular-nums">{t("weekLead", { served, missed })}</p>
      <ul className="mt-5 flex items-end gap-2">
        {days.map((d, i) => {
          const today = i === days.length - 1;
          const summary = t("weekDay", {
            day: at(d.day).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }),
            served: d.served,
            missed: d.noShow,
          });
          return (
            <li key={d.day} className="week-day grid flex-1 justify-items-center gap-1.5">
              <span className="sr-only">{summary}</span>
              <span aria-hidden className={`text-xs tabular-nums ${today ? "font-semibold text-fg" : "text-fg-muted"}`}>
                {d.served}
              </span>
              <Tooltip label={summary}>
                <span aria-hidden className="flex h-28 w-full items-end">
                  <span
                    className={`week-bar w-full rounded-t-[6px] rounded-b-[2px] ${
                      d.served === 0 ? "bg-hairline" : today ? "bg-accent" : "bg-accent/35"
                    }`}
                    style={{ height: d.served === 0 ? "3px" : `${Math.max(6, (d.served / peak) * 100)}%` }}
                  />
                </span>
              </Tooltip>
              <span aria-hidden className={`text-[0.6875rem] ${today ? "font-semibold text-fg" : "text-fg-muted"}`}>
                {at(d.day).toLocaleDateString(locale, { weekday: "short" }).replace(".", "")}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
