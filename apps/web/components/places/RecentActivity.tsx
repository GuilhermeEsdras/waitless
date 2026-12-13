"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { SkeletonArea } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { type ActivityItem, places, type QueueSummary } from "@/lib/api";

// Same as QueueAdmin.ACTIVITY_PAGE: a shorter page means there is nothing older.
const PAGE = 20;
const OUTCOMES = ["SERVED", "NO_SHOW", "CANCELLED"] as const;
type Outcome = (typeof OUTCOMES)[number];

const STATUS_STYLE: Record<ActivityItem["status"], string> = {
  SERVED: "bg-accent/10 text-accent",
  NO_SHOW: "bg-danger/10 text-danger",
  CANCELLED: "bg-hairline text-fg-muted",
  WAITING: "bg-hairline text-fg-muted",
  CALLED: "bg-accent/10 text-accent",
};

const keyOf = (item: ActivityItem) => `${item.queueCode}-${item.number}-${item.issuedAt}`;

/** Closed tickets across the business, filtered by queue and outcome. `tick` asks for the newest page again. */
export function RecentActivity({
  organizationId,
  queues,
  tick,
}: {
  organizationId: string;
  queues: QueueSummary[];
  tick: number;
}) {
  const t = useTranslations("places");
  const tc = useTranslations("console");
  const tcommon = useTranslations("common");
  const locale = useLocale();
  const [queue, setQueue] = useState("");
  const [status, setStatus] = useState<Outcome | "">("");
  const [items, setItems] = useState<ActivityItem[]>();
  const [more, setMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<unknown>();
  // Answers for a filter that is no longer selected are dropped.
  const view = useRef(0);
  const loaded = useRef(false);

  const page = useCallback(
    (before?: string) =>
      places.activity(organizationId, { queue: queue || undefined, status: status || undefined, before }),
    [organizationId, queue, status],
  );

  const loadFirst = useCallback(async () => {
    const id = view.current;
    try {
      const first = await page();
      if (id !== view.current) return;
      // Older pages already on screen stay below the fresh first page.
      setItems((current) => {
        if (!current) return first;
        const fresh = new Set(first.map(keyOf));
        return [...first, ...current.filter((item) => !fresh.has(keyOf(item)))];
      });
      // Later refreshes only add newer rows, so whether older ones exist is settled by the first load.
      if (!loaded.current) setMore(first.length === PAGE);
      loaded.current = true;
      setError(undefined);
    } catch (e) {
      if (id === view.current) setError(e);
    }
  }, [page]);

  useEffect(() => {
    view.current += 1;
    loaded.current = false;
    setItems(undefined);
    setMore(false);
    setError(undefined);
    void loadFirst();
  }, [loadFirst]);

  const firstTick = useRef(tick);
  useEffect(() => {
    if (tick === firstTick.current) return;
    void loadFirst();
    // Only a new tick refreshes; a filter change already loads above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  async function loadMore() {
    const last = items?.at(-1)?.closedAt;
    if (!last) return;
    const id = view.current;
    setLoadingMore(true);
    try {
      const older = await page(last);
      if (id !== view.current) return;
      setItems((current) => [...(current ?? []), ...older]);
      setMore(older.length === PAGE);
    } catch (e) {
      if (id === view.current) setError(e);
    } finally {
      setLoadingMore(false);
    }
  }

  const formatTime = (iso: string) => {
    const date = new Date(iso);
    const time = { hour: "2-digit", minute: "2-digit" } as const;
    return date.toDateString() === new Date().toDateString()
      ? date.toLocaleTimeString(locale, time)
      : date.toLocaleString(locale, { day: "numeric", month: "short", ...time });
  };

  return (
    <section
      aria-labelledby="recent-activity-title"
      className="rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]"
    >
      <div className="p-5 pb-4">
        <h2 id="recent-activity-title" className="text-lg font-semibold tracking-[-0.02em]">
          {t("activityTitle")}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <select
            aria-label={t("filterQueue")}
            className="field min-h-11 text-sm"
            value={queue}
            onChange={(e) => setQueue(e.target.value)}
          >
            <option value="">{t("filterAllQueues")}</option>
            {queues.map((q) => (
              <option key={q.code} value={q.code}>
                {q.name}
              </option>
            ))}
          </select>
          <select
            aria-label={t("filterOutcome")}
            className="field min-h-11 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value as Outcome | "")}
          >
            <option value="">{t("filterAllOutcomes")}</option>
            {OUTCOMES.map((outcome) => (
              <option key={outcome} value={outcome}>
                {tc(`ticketStatus${outcome}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && !items ? (
        <div className="px-5 pb-5">
          <ErrorNote error={error} onRetry={() => void loadFirst()} />
        </div>
      ) : !items ? (
        <SkeletonArea label={tcommon("loading")} className="divide-y divide-hairline border-t border-hairline">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3.5">
              <div className="sk h-7 w-14" />
              <div className="grid flex-1 gap-1.5">
                <div className="sk h-4 w-28" />
                <div className="sk h-3 w-36 max-w-full" />
              </div>
              <div className="sk sk-pill h-6 w-16" />
            </div>
          ))}
        </SkeletonArea>
      ) : items.length === 0 ? (
        <p className="border-t border-hairline px-5 py-6 text-sm text-fg-muted">
          {queue || status ? t("activityNoMatch") : t("activityEmpty")}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-hairline border-t border-hairline">
            {items.map((item) => {
              const waited = item.calledAt
                ? Math.max(0, Math.round((Date.parse(item.calledAt) - Date.parse(item.issuedAt)) / 60_000))
                : null;
              return (
                <li key={keyOf(item)} className="row-in flex items-center gap-3 px-5 py-3 text-sm">
                  <span className="w-14 shrink-0 font-display text-2xl leading-none font-bold tabular-nums">
                    {item.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-fg">
                      {item.firstName ?? item.queueName}
                      {item.firstName && <span className="font-normal text-fg-muted"> · {item.queueName}</span>}
                    </p>
                    <p className="truncate text-xs text-fg-muted tabular-nums">
                      <time dateTime={item.closedAt ?? item.issuedAt}>
                        {formatTime(item.closedAt ?? item.issuedAt)}
                      </time>
                      {item.desk && <span> · {item.desk}</span>}
                      {waited !== null && <span> · {t("waitedMinutes", { minutes: waited })}</span>}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[item.status]}`}
                  >
                    {tc(`ticketStatus${item.status}`)}
                  </span>
                </li>
              );
            })}
          </ul>
          {more && (
            <div className="border-t border-hairline p-3">
              <button
                type="button"
                className="btn btn-quiet min-h-11 w-full"
                disabled={loadingMore}
                aria-busy={loadingMore}
                onClick={loadMore}
              >
                {loadingMore && <Spinner className="size-3.5" />}
                {t("loadMore")}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
