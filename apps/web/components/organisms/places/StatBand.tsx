"use client";

import NumberFlow from "@number-flow/react";
import { PeopleDots } from "@/components/atoms/PeopleDots";

export type Stat = {
  label: string;
  /** null shows the `empty` text instead, so an empty day never reads as zero. */
  value: number | null;
  prefix?: string;
  suffix?: string;
  empty?: string;
  live?: boolean;
};

/**
 * The day in numbers. People waiting right now come first, drawn as the line they are standing in,
 * because that is the one number that asks for something. The rest is for reference.
 */
export function StatBand({
  waiting,
  stats,
  label,
  className = "",
}: {
  waiting: { label: string; value: number };
  stats: Stat[];
  label: string;
  className?: string;
}) {
  return (
    <dl
      aria-label={label}
      className={`grid grid-cols-3 overflow-hidden rounded-lg bg-surface shadow-[0_0_0_1px_var(--hairline)] lg:grid-cols-[1.725fr_1fr_1fr_1fr] ${className}`}
    >
      <div className="relative col-span-3 bg-(--stub-bg) px-6 py-5 text-(--stub-fg) lg:col-span-1 lg:py-6">
        <dt className="text-sm font-medium opacity-80">{waiting.label}</dt>
        <dd className="mt-1">
          <NumberFlow
            value={waiting.value}
            className="font-display text-6xl leading-none font-bold tracking-[-0.02em] tabular-nums"
          />
          <PeopleDots
            count={waiting.value}
            max={15}
            className="absolute top-1/2 right-6 max-w-[7.25rem] -translate-y-1/2 content-center"
          />
        </dd>
      </div>
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col justify-between gap-2 border-hairline p-4 not-last:border-r sm:p-6"
        >
          <dt className="text-[0.8125rem] leading-snug font-medium text-fg-muted">
            {stat.live && <span className="live-dot mr-1.5 inline-block text-accent" aria-hidden />}
            {stat.label}
          </dt>
          <dd className="flex min-h-9 items-end">
            {stat.value === null ? (
              <span className="text-sm text-fg-muted">{stat.empty}</span>
            ) : (
              <NumberFlow
                value={stat.value}
                prefix={stat.prefix}
                suffix={stat.suffix}
                className="font-display text-3xl leading-none font-bold tabular-nums sm:text-4xl"
              />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
