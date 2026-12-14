"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge, type BadgeTone } from "@/components/atoms/Badge";
import type { ActivityItem } from "@/lib/api";

const STATUS_TONE: Record<ActivityItem["status"], BadgeTone> = {
  SERVED: "accent",
  NO_SHOW: "danger",
  CANCELLED: "muted",
  WAITING: "muted",
  CALLED: "accent",
};

export const serviceKey = (item: ActivityItem) => `${item.queueCode}-${item.number}-${item.issuedAt}`;

/** One closed ticket in a list: who, where, how long they waited and how it ended. */
export function ServiceRow({ item }: { item: ActivityItem }) {
  const t = useTranslations("places");
  const tc = useTranslations("console");
  const locale = useLocale();
  const closed = item.closedAt ?? item.calledAt ?? item.issuedAt;
  const waited = item.calledAt
    ? Math.max(0, Math.round((Date.parse(item.calledAt) - Date.parse(item.issuedAt)) / 60_000))
    : null;

  const formatTime = (iso: string) => {
    const date = new Date(iso);
    const time = { hour: "2-digit", minute: "2-digit" } as const;
    return date.toDateString() === new Date().toDateString()
      ? date.toLocaleTimeString(locale, time)
      : date.toLocaleString(locale, { day: "numeric", month: "short", ...time });
  };

  return (
    <li className="row-in flex items-center gap-3 px-5 py-3 text-sm">
      <span className="w-14 shrink-0 font-display text-2xl leading-none font-bold tabular-nums">{item.number}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-fg">
          {item.firstName ?? item.queueName}
          {item.firstName && <span className="font-normal text-fg-muted"> · {item.queueName}</span>}
        </p>
        <p className="text-xs text-pretty text-fg-muted tabular-nums">
          <time dateTime={closed}>{formatTime(closed)}</time>
          {item.desk && <span> · {item.desk}</span>}
          {waited !== null && <span> · {t("waitedMinutes", { minutes: waited })}</span>}
        </p>
      </div>
      <Badge tone={STATUS_TONE[item.status]}>{tc(`ticketStatus${item.status}`)}</Badge>
    </li>
  );
}
