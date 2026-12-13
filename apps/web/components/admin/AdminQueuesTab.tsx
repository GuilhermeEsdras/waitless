"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { QUEUE_STATUS_STYLE, toQueueStatus } from "@/components/admin/queueStatus";
import { AdminListSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { useConfirm } from "@/components/ui/Confirm";
import { admin, type AdminQueueItem } from "@/lib/api";

type QueueFilter = "all" | "business" | "guest" | "archived" | "demo";

export function AdminQueuesTab({ csrf, onError }: { csrf: string; onError: (err: unknown) => void }) {
  const t = useTranslations("admin");
  const confirm = useConfirm();
  const tp = useTranslations("places");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<AdminQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await admin.queues(filter, search));
    } catch (e) {
      onError(e);
    } finally {
      setLoading(false);
    }
  }, [filter, search, onError]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function setStatus(code: string, action: "open" | "pause" | "close") {
    setBusyAction(`${code}:${action}`);
    try {
      await admin.queueStatus(csrf, code, action);
      toast.success(t("queueStatusUpdated", { code }));
      await load();
    } catch (e) {
      onError(e);
    } finally {
      setBusyAction(null);
    }
  }

  async function archive(code: string) {
    if (
      !(await confirm({
        title: t("queueArchiveTitle", { code }),
        body: t("queueArchiveBody"),
        action: t("actionArchive"),
        danger: true,
      }))
    )
      return;
    setBusyAction(`${code}:archive`);
    try {
      await admin.archiveQueue(csrf, code);
      toast.success(t("queueArchivedNotice", { code }));
      await load();
    } catch (e) {
      onError(e);
    } finally {
      setBusyAction(null);
    }
  }

  async function saveRename(e: React.FormEvent, code: string) {
    e.preventDefault();
    if (!draftName.trim()) return;
    setBusyAction(`${code}:rename`);
    try {
      await admin.updateQueue(csrf, code, { name: draftName.trim() });
      setEditingCode(null);
      toast.success(t("queueUpdatedNotice", { code }));
      await load();
    } catch (err) {
      onError(err);
    } finally {
      setBusyAction(null);
    }
  }

  async function remove(code: string) {
    if (
      !(await confirm({
        title: t("queueDeleteTitle", { code }),
        body: t("queueDeleteBody"),
        action: t("actionDelete"),
        danger: true,
      }))
    )
      return;
    setBusyAction(`${code}:delete`);
    try {
      await admin.deleteQueue(csrf, code);
      toast.success(t("queueDeletedNotice", { code }));
      await load();
    } catch (e) {
      onError(e);
    } finally {
      setBusyAction(null);
    }
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "2-digit" });

  return (
    <section className="mt-6 grid gap-4" aria-label={t("tabQueues")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-full bg-surface p-1 shadow-[inset_0_0_0_1px_var(--hairline)]">
          {(["all", "business", "guest", "archived", "demo"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
                filter === option ? "bg-fg text-bg" : "text-fg-muted hover:text-fg"
              }`}
            >
              {t(`queueFilter_${option}`)}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="field min-h-10 max-w-xs text-sm"
          placeholder={t("searchQueues")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && items.length === 0 ? (
        <AdminListSkeleton label={tc("loading")} />
      ) : items.length === 0 ? (
        <p className="rounded-lg bg-surface p-6 text-sm text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid gap-3">
          {items.map((q) => {
            const st = toQueueStatus(q.status);
            const busy = busyAction?.startsWith(`${q.code}:`) ?? false;
            const isEditing = editingCode === q.code;
            return (
              <li key={q.code} className="panel p-4">
                {isEditing ? (
                  <form onSubmit={(e) => saveRename(e, q.code)} className="flex flex-wrap items-center gap-2">
                    <input
                      className="field min-h-10 max-w-xs text-sm"
                      maxLength={60}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="btn btn-primary min-h-10 px-4 text-xs"
                      disabled={busy}
                      aria-busy={busyAction === `${q.code}:rename`}
                    >
                      {busyAction === `${q.code}:rename` && <Spinner className="size-3.5" />}
                      {t("save")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-quiet min-h-10 px-4 text-xs"
                      onClick={() => setEditingCode(null)}
                    >
                      {t("cancel")}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{q.name}</span>
                        <span className="rounded bg-bg px-2 py-0.5 font-mono text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
                          {q.code}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${QUEUE_STATUS_STYLE[st]}`}>
                          {tp(`status${st}`)}
                        </span>
                        {q.archived && (
                          <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger">
                            {t("archivedBadge")}
                          </span>
                        )}
                        {q.demo ? (
                          <span className="rounded-full bg-accent/10 px-2 py-0.5 font-mono text-xs font-semibold text-accent">
                            DEMO
                          </span>
                        ) : q.guest ? (
                          <span className="rounded-full bg-hairline px-2 py-0.5 text-xs text-fg-muted">
                            {t("guestBadge")}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-fg-muted tabular-nums">
                        {q.organizationName}
                        {q.ownerEmail ? ` · ${q.ownerEmail}` : ""} ·{" "}
                        {t("queueStats", { waiting: q.waiting, served: q.servedTotal, total: q.ticketsTotal })} ·{" "}
                        {formatDate(q.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {!q.archived && (
                        <Link href={`/console/${q.code}`} className="btn btn-primary min-h-9 px-3 text-xs">
                          {t("openConsole")}
                        </Link>
                      )}
                      {!q.archived && !q.demo && (
                        <button
                          type="button"
                          className="btn btn-quiet min-h-9 px-3 text-xs"
                          disabled={busy}
                          onClick={() => {
                            setEditingCode(q.code);
                            setDraftName(q.name);
                          }}
                        >
                          {t("actionRename")}
                        </button>
                      )}
                      {!q.archived && q.status !== "OPEN" && (
                        <button
                          type="button"
                          className="btn btn-quiet min-h-9 px-3 text-xs"
                          disabled={busy}
                          aria-busy={busyAction === `${q.code}:open`}
                          onClick={() => setStatus(q.code, "open")}
                        >
                          {busyAction === `${q.code}:open` && <Spinner className="size-3" />}
                          {t("actionOpen")}
                        </button>
                      )}
                      {!q.archived && q.status === "OPEN" && (
                        <button
                          type="button"
                          className="btn btn-quiet min-h-9 px-3 text-xs"
                          disabled={busy}
                          aria-busy={busyAction === `${q.code}:pause`}
                          onClick={() => setStatus(q.code, "pause")}
                        >
                          {busyAction === `${q.code}:pause` && <Spinner className="size-3" />}
                          {t("actionPause")}
                        </button>
                      )}
                      {!q.archived && q.status !== "CLOSED" && (
                        <button
                          type="button"
                          className="btn btn-quiet min-h-9 px-3 text-xs"
                          disabled={busy}
                          aria-busy={busyAction === `${q.code}:close`}
                          onClick={() => setStatus(q.code, "close")}
                        >
                          {busyAction === `${q.code}:close` && <Spinner className="size-3" />}
                          {t("actionClose")}
                        </button>
                      )}
                      {!q.archived && !q.demo && (
                        <button
                          type="button"
                          className="btn btn-quiet min-h-9 px-3 text-xs"
                          disabled={busy}
                          aria-busy={busyAction === `${q.code}:archive`}
                          onClick={() => archive(q.code)}
                        >
                          {busyAction === `${q.code}:archive` && <Spinner className="size-3" />}
                          {t("actionArchive")}
                        </button>
                      )}
                      {!q.demo && (
                        <button
                          type="button"
                          className="btn btn-quiet min-h-9 px-3 text-xs text-danger"
                          disabled={busy}
                          aria-busy={busyAction === `${q.code}:delete`}
                          onClick={() => remove(q.code)}
                        >
                          {busyAction === `${q.code}:delete` && <Spinner className="size-3" />}
                          {t("actionDelete")}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
