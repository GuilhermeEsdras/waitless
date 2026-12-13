"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { SkeletonArea } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { Select } from "@/components/ui/Select";
import { type ActivityItem, places, type QueueSummary } from "@/lib/api";
import { ServiceRow, serviceKey } from "./ServiceRow";

// Same as QueueAdmin.ACTIVITY_PAGE: a shorter page means there is nothing older.
const PAGE = 20;
const OUTCOMES = ["SERVED", "NO_SHOW", "CANCELLED"] as const;
type Outcome = (typeof OUTCOMES)[number];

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
        const fresh = new Set(first.map(serviceKey));
        return [...first, ...current.filter((item) => !fresh.has(serviceKey(item)))];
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
    // oxlint-disable-next-line react-hooks/exhaustive-deps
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

  return (
    <section aria-labelledby="recent-activity-title" className="panel">
      <div className="p-5 pb-4">
        <h2 id="recent-activity-title" className="text-lg font-semibold tracking-[-0.02em]">
          {t("activityTitle")}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Select
            label={t("filterQueue")}
            hideLabel
            className="min-h-11 px-3 text-sm"
            value={queue}
            options={[
              { value: "", label: t("filterAllQueues") },
              ...queues.map((q) => ({ value: q.code, label: q.name })),
            ]}
            onChange={setQueue}
          />
          <Select
            label={t("filterOutcome")}
            hideLabel
            className="min-h-11 px-3 text-sm"
            value={status}
            options={[
              { value: "", label: t("filterAllOutcomes") },
              ...OUTCOMES.map((outcome) => ({ value: outcome, label: tc(`ticketStatus${outcome}`) })),
            ]}
            onChange={setStatus}
          />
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
            {items.map((item) => (
              <ServiceRow key={serviceKey(item)} item={item} />
            ))}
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
