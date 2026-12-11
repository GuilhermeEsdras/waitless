"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Spinner } from "@/components/Spinner";
import { places, type QueueSummary } from "@/lib/api";
import { appUrl } from "@/lib/storage";

const MAX_DESKS = 20;

/** One queue on the dashboard: live metrics, pre-registered desks, quick actions, and settings. */
export function QueueItem({
  queue,
  canManage,
  csrfToken,
  onChanged,
}: {
  queue: QueueSummary;
  canManage: boolean;
  csrfToken: string;
  onChanged: () => void;
}) {
  const t = useTranslations("places");
  const [name, setName] = useState(queue.name);
  const [desks, setDesks] = useState<string[]>(queue.desks);
  const [newDesk, setNewDesk] = useState("");
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busy = busyAction !== null;
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    setName(queue.name);
    setDesks(queue.desks);
  }, [queue.name, queue.desks]);

  async function run(key: string, action: () => Promise<unknown>) {
    setBusyAction(key);
    setError(undefined);
    try {
      await action();
      onChanged();
    } catch (e) {
      setError(e);
    } finally {
      setBusyAction(null);
    }
  }

  function addDesk() {
    const trimmed = newDesk.trim();
    if (!trimmed || desks.length >= MAX_DESKS) return;
    if (desks.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
      setNewDesk("");
      return;
    }
    const next = [...desks, trimmed];
    setDesks(next);
    setNewDesk("");
    run("add-desk", () => places.updateQueue(csrfToken, queue.code, { desks: next }));
  }

  function removeDesk(target: string) {
    const next = desks.filter((d) => d !== target);
    setDesks(next);
    run(`rm-desk-${target}`, () => places.updateQueue(csrfToken, queue.code, { desks: next }));
  }

  const paceMinutes = queue.averageServiceSeconds ? Math.max(1, Math.round(queue.averageServiceSeconds / 60)) : null;

  return (
    <li className="row-in grid gap-4 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-xl font-semibold tracking-[-0.02em]">{queue.name}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-fg-muted">
            <span className="font-mono tracking-wider">{queue.code}</span>
            <span aria-hidden>·</span>
            <span>{t(`status${queue.status}`)}</span>
            <span aria-hidden>·</span>
            <span className="tabular-nums">{t("waiting", { count: queue.waiting })}</span>
            <span aria-hidden>·</span>
            <span className="tabular-nums">{t("servedToday", { count: queue.servedToday })}</span>
            {queue.viewers > 0 && (
              <>
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-fg tabular-nums">
                  <span className="live-dot text-accent" aria-hidden />
                  {t("viewers", { count: queue.viewers })}
                </span>
              </>
            )}
            {paceMinutes !== null && (
              <>
                <span aria-hidden>·</span>
                <span className="tabular-nums">{t("pace", { minutes: paceMinutes })}</span>
              </>
            )}
          </p>
        </div>
        <span className="font-display text-3xl font-bold leading-none text-fg-muted" aria-hidden>
          {queue.prefix}
        </span>
      </div>

      {queue.desks.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label={t("desksLabel")}>
          {queue.desks.map((d) => (
            <span key={d} className="rounded-full bg-bg px-2.5 py-0.5 text-xs font-medium text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
              {d}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={`/console/${queue.code}`} className="btn btn-primary">
          {t("openConsole")}
        </Link>
        <Link href={`/poster/${queue.code}`} className="btn btn-quiet">
          {t("poster")}
        </Link>
        <Link href={`/display/${queue.code}`} className="btn btn-quiet">
          {t("tv")}
        </Link>
        <button
          type="button"
          className="btn btn-quiet min-w-28"
          onClick={async () => {
            await navigator.clipboard.writeText(appUrl(`/join/${queue.code}`));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? t("linkCopied") : t("copyJoinLink")}
        </button>
      </div>

      {canManage && (
        <details className="group text-sm">
          <summary className="cursor-pointer font-medium text-fg-muted hover:text-fg">{t("edit")}</summary>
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
                <input className="field min-h-11" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <button className="btn btn-quiet min-h-11" disabled={busy || name.trim() === queue.name} aria-busy={busyAction === "rename"}>
                {busyAction === "rename" && <Spinner className="size-3.5" />}
                {t("save")}
              </button>
            </form>

            <div className="grid gap-2.5 border-t border-hairline pt-4">
              <div>
                <p className="font-medium text-fg">{t("desksTitle")}</p>
                <p className="text-xs text-fg-muted">{t("desksHint")}</p>
              </div>
              {desks.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {desks.map((d) => (
                    <li
                      key={d}
                      className="inline-flex items-center gap-1.5 rounded-full bg-bg py-1 pl-3 pr-2 text-xs font-medium text-fg shadow-[inset_0_0_0_1px_var(--hairline)]"
                    >
                      <span>{d}</span>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={t("removeDesk", { name: d })}
                        className="grid size-5 place-items-center rounded-full text-fg-muted hover:bg-hairline hover:text-danger"
                        onClick={() => removeDesk(d)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap items-end gap-3">
                <label className="grid flex-1 gap-1.5">
                  <span className="sr-only">{t("deskPlaceholder")}</span>
                  <input
                    className="field min-h-11"
                    maxLength={20}
                    value={newDesk}
                    placeholder={t("deskPlaceholder")}
                    onChange={(e) => setNewDesk(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                        e.preventDefault();
                        addDesk();
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-quiet min-h-11"
                  disabled={busy || !newDesk.trim() || desks.length >= MAX_DESKS}
                  aria-busy={busyAction === "add-desk"}
                  onClick={addDesk}
                >
                  {busyAction === "add-desk" && <Spinner className="size-3.5" />}
                  {t("addDesk")}
                </button>
              </div>
            </div>

            {queue.staffLink && <p className="text-fg-muted">{t("staffLinkOn")}</p>}
            <ErrorNote error={error} />
            <button
              type="button"
              className="inline-flex w-fit items-center gap-1.5 font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
              disabled={busy}
              aria-busy={busyAction === "archive"}
              onClick={() => {
                if (window.confirm(t("archiveConfirm", { name: queue.name }))) run("archive", () => places.archiveQueue(csrfToken, queue.code));
              }}
            >
              {busyAction === "archive" && <Spinner className="size-3.5" />}
              {t("archive")}
            </button>
          </div>
        </details>
      )}
    </li>
  );
}
