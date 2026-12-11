"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Spinner } from "@/components/Spinner";
import { type ActivityItem } from "@/lib/api";

const STATUS_STYLE: Record<ActivityItem["status"], string> = {
  SERVED: "bg-accent/10 text-accent",
  NO_SHOW: "bg-danger/10 text-danger",
  CANCELLED: "bg-hairline text-fg-muted",
  WAITING: "bg-hairline text-fg-muted",
  CALLED: "bg-accent/10 text-accent",
};

/** Recent closed tickets across all queues of the organization. */
export function RecentActivity({
  items,
  onRefresh,
}: {
  items: ActivityItem[];
  onRefresh: () => Promise<unknown> | void;
}) {
  const t = useTranslations("places");
  const tc = useTranslations("console");
  const locale = useLocale();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <section className="mt-12 border-t border-hairline pt-8" aria-labelledby="recent-activity-title">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 id="recent-activity-title" className="text-xl font-semibold tracking-[-0.02em]">
            {t("activityTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">{t("activityLead")}</p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg"
          disabled={refreshing}
          aria-busy={refreshing}
          onClick={() => void refresh()}
        >
          {refreshing && <Spinner className="size-3.5" />}
          {t("refresh")}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 rounded-lg p-5 text-sm text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">{t("activityEmpty")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
          {items.map((item) => {
            const closedAt = item.closedAt ?? item.calledAt ?? item.issuedAt;
            const waitMins =
              item.calledAt && item.issuedAt
                ? Math.max(0, Math.round((new Date(item.calledAt).getTime() - new Date(item.issuedAt).getTime()) / 60_000))
                : null;
            return (
              <li
                key={`${item.queueCode}-${item.number}-${item.issuedAt}`}
                className="row-in flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="font-display text-2xl font-bold leading-none tabular-nums">{item.number}</span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-fg">
                      {item.queueName}
                      {item.firstName ? ` · ${item.firstName}` : ""}
                    </p>
                    <p className="truncate text-xs text-fg-muted">
                      {item.desk && <span>{item.desk} · </span>}
                      {waitMins !== null && <span>{t("waitedMinutes", { minutes: waitMins })} · </span>}
                      <time className="tabular-nums">{formatTime(closedAt)}</time>
                    </p>
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[item.status]}`}>
                  {tc(`ticketStatus${item.status}`)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
