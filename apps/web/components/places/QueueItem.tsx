"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { places, type QueueSummary } from "@/lib/api";

/** One queue on the dashboard: how it's doing, the way into the console, and its settings. */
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      onChanged();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="row-in grid gap-4 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-xl font-semibold tracking-[-0.02em]">{queue.name}</h3>
          <p className="mt-1 text-sm text-fg-muted">
            <span className="font-mono tracking-wider">{queue.code}</span> · {t(`status${queue.status}`)} ·{" "}
            {t("waiting", { count: queue.waiting })}, {t("servedToday", { count: queue.servedToday })}
          </p>
        </div>
        <span className="font-display text-3xl font-bold leading-none text-fg-muted" aria-hidden>
          {queue.prefix}
        </span>
      </div>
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
      </div>
      {canManage && (
        <details className="group text-sm">
          <summary className="cursor-pointer font-medium text-fg-muted hover:text-fg">{t("edit")}</summary>
          <div className="mt-4 grid gap-4">
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => places.renameQueue(csrfToken, queue.code, name));
              }}
            >
              <label className="grid flex-1 gap-2">
                <span className="font-medium text-fg">{t("name")}</span>
                <input className="field min-h-11" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <button className="btn btn-quiet min-h-11" disabled={busy || name.trim() === queue.name}>
                {t("save")}
              </button>
            </form>
            {queue.staffLink && <p className="text-fg-muted">{t("staffLinkOn")}</p>}
            <ErrorNote error={error} />
            <button
              type="button"
              className="w-fit font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
              disabled={busy}
              onClick={() => {
                if (window.confirm(t("archiveConfirm", { name: queue.name }))) run(() => places.archiveQueue(csrfToken, queue.code));
              }}
            >
              {t("archive")}
            </button>
          </div>
        </details>
      )}
    </li>
  );
}
