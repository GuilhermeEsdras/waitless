"use client";

import NumberFlow from "@number-flow/react";

export type Stat = {
  label: string;
  /** null shows the `empty` text instead, so an empty day never reads as zero. */
  value: number | null;
  prefix?: string;
  suffix?: string;
  empty?: string;
  live?: boolean;
};

/** The headline numbers in one band. Hairlines come from the grid gap, so they line up at any column count. */
export function StatBand({ stats, label, className = "" }: { stats: Stat[]; label: string; className?: string }) {
  return (
    <dl
      aria-label={label}
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-hairline shadow-[0_0_0_1px_var(--hairline)] sm:grid-cols-4 ${className}`}
    >
      {stats.map((stat) => (
        <div key={stat.label} className="bg-surface p-4">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
            {stat.live && <span className="live-dot text-accent" aria-hidden />}
            {stat.label}
          </dt>
          <dd className="mt-1 flex min-h-9 items-center">
            {stat.value === null ? (
              <span className="text-sm text-fg-muted">{stat.empty}</span>
            ) : (
              <NumberFlow
                value={stat.value}
                prefix={stat.prefix}
                suffix={stat.suffix}
                className="font-display text-3xl leading-none font-bold tabular-nums"
              />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
