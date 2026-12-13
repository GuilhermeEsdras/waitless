"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Spinner } from "@/components/Spinner";
import { api, places, type QueueStatus, type QueueSummary } from "@/lib/api";
import { appUrl } from "@/lib/storage";
import { DeskEditor } from "./DeskEditor";

const STATUS_STYLE: Record<QueueStatus, string> = {
  OPEN: "bg-accent/10 text-accent",
  PAUSED: "bg-hairline text-fg",
  CLOSED: "bg-hairline text-fg-muted",
};

/** One queue on the dashboard: how it is going, who is at each desk, quick actions and settings. */
export function QueueItem({
  queue,
  canManage,
  csrfToken,
  onChanged,
}: {
  queue: QueueSummary;
  canManage: boolean;
  csrfToken: string;
  onChanged: () => Promise<unknown> | void;
}) {
  const t = useTranslations("places");
  const [name, setName] = useState(queue.name);
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busy = busyAction !== null;
  const [error, setError] = useState<unknown>();
  const settings = useRef<HTMLDetailsElement>(null);

  useEffect(() => setName(queue.name), [queue.name]);

  async function run(key: string, action: () => Promise<unknown>) {
    setBusyAction(key);
    setError(undefined);
    try {
      await action();
      await onChanged();
    } catch (e) {
      setError(e);
    } finally {
      setBusyAction(null);
    }
  }

  const open = queue.status === "OPEN";
  const paceMinutes = queue.averageServiceSeconds ? Math.max(1, Math.round(queue.averageServiceSeconds / 60)) : null;
  // Registered desks first, then any desk staff typed by hand that has someone at it now.
  const serving = new Map(
    queue.nowServing.map((c) => [(c.desk ?? "").toLowerCase(), c.number]).reverse() as [string, string][],
  );
  const registered = new Set(queue.desks.map((d) => d.toLowerCase()));
  const desks = [
    ...queue.desks.map((d) => ({ name: d, number: serving.get(d.toLowerCase()) })),
    ...queue.nowServing
      .filter((c) => !registered.has((c.desk ?? "").toLowerCase()))
      .map((c) => ({ name: c.desk ?? t("noDesk"), number: c.number })),
  ];

  return (
    <li className="row-in grid gap-5 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="text-xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{queue.name}</h3>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[queue.status]}`}>
              {t(`status${queue.status}`)}
            </span>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-muted tabular-nums">
            <span className="font-mono tracking-wider">{queue.code}</span>
            <span>{t("waiting", { count: queue.waiting })}</span>
            <span>{t("servedToday", { count: queue.servedToday })}</span>
            {paceMinutes !== null && <span>{t("pace", { minutes: paceMinutes })}</span>}
            {queue.viewers > 0 && (
              <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                <span className="live-dot text-accent" aria-hidden />
                {t("viewers", { count: queue.viewers })}
              </span>
            )}
          </p>
        </div>
        <span className="font-display text-3xl leading-none font-bold text-fg-muted" aria-hidden>
          {queue.prefix}
        </span>
      </div>

      {desks.length > 0 ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2" aria-label={t("desksNow")}>
          {desks.map((desk, i) => (
            <li
              key={`${desk.name}-${i}`}
              className={`rounded-md px-3.5 py-2.5 ${desk.number ? "bg-accent/10" : "bg-bg shadow-[inset_0_0_0_1px_var(--hairline)]"}`}
            >
              <p className="truncate text-xs font-medium text-fg-muted">{desk.name}</p>
              {desk.number ? (
                <p className="mt-0.5 font-display text-2xl leading-tight font-bold tabular-nums">{desk.number}</p>
              ) : (
                <p className="mt-0.5 text-sm leading-[1.875rem] text-fg-muted">{t("deskFree")}</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        canManage && (
          <button
            type="button"
            className="flex items-center justify-between gap-3 rounded-md bg-bg px-4 py-3 text-left text-sm text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)] hover:text-fg"
            onClick={() => {
              if (!settings.current) return;
              settings.current.open = true;
              settings.current.querySelector<HTMLInputElement>("[data-desks] input")?.focus();
            }}
          >
            <span>{t("desksEmpty")}</span>
            <span className="shrink-0 font-semibold text-accent">{t("desksSetUp")}</span>
          </button>
        )
      )}

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Link href={`/console/${queue.code}`} className="btn btn-primary col-span-2 min-h-11">
          {t("openConsole")}
        </Link>
        <button
          type="button"
          className="btn btn-quiet min-h-11"
          disabled={busy}
          aria-busy={busyAction === "status"}
          onClick={() => run("status", () => api.queueStatus(queue.code, { csrfToken }, open ? "pause" : "open"))}
        >
          {busyAction === "status" && <Spinner className="size-3.5" />}
          {open ? t("pauseQueue") : t("openQueue")}
        </button>
        <Link href={`/poster/${queue.code}`} className="btn btn-quiet min-h-11">
          {t("poster")}
        </Link>
        <Link href={`/display/${queue.code}`} className="btn btn-quiet min-h-11">
          {t("tv")}
        </Link>
        <button
          type="button"
          className="btn btn-quiet min-h-11 sm:min-w-28"
          onClick={async () => {
            await navigator.clipboard.writeText(appUrl(`/join/${queue.code}`));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? t("linkCopied") : t("copyJoinLink")}
        </button>
      </div>
      <ErrorNote error={error} />

      {canManage && (
        <details ref={settings} className="text-sm">
          <summary className="w-fit cursor-pointer font-medium text-fg-muted hover:text-fg">{t("edit")}</summary>
          <div className="mt-4 grid gap-5">
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                run("rename", () => places.updateQueue(csrfToken, queue.code, { name }));
              }}
            >
              <label className="grid flex-1 gap-2">
                <span className="font-medium text-fg">{t("name")}</span>
                <input
                  className="field min-h-11"
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <button
                className="btn btn-quiet min-h-11"
                disabled={busy || name.trim() === queue.name}
                aria-busy={busyAction === "rename"}
              >
                {busyAction === "rename" && <Spinner className="size-3.5" />}
                {t("save")}
              </button>
            </form>

            <div data-desks className="border-t border-hairline pt-4">
              <DeskEditor
                desks={queue.desks}
                busy={busy}
                onChange={(next) => run("desks", () => places.updateQueue(csrfToken, queue.code, { desks: next }))}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
              <button
                type="button"
                className="inline-flex min-h-11 w-fit items-center gap-1.5 font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
                disabled={busy}
                aria-busy={busyAction === "archive"}
                onClick={() => {
                  if (window.confirm(t("archiveConfirm", { name: queue.name })))
                    run("archive", () => places.archiveQueue(csrfToken, queue.code));
                }}
              >
                {busyAction === "archive" && <Spinner className="size-3.5" />}
                {t("archive")}
              </button>
              {queue.staffLink && <p className="text-fg-muted">{t("staffLinkOn")}</p>}
            </div>
          </div>
        </details>
      )}
    </li>
  );
}
