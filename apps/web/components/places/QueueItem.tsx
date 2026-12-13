"use client";

import NumberFlow from "@number-flow/react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorNote } from "@/components/ErrorNote";
import { Spinner } from "@/components/Spinner";
import { useConfirm } from "@/components/ui/Confirm";
import {
  CopyIcon,
  DotsThreeIcon,
  GearSixIcon,
  PauseIcon,
  PlayIcon,
  QrCodeIcon,
  TelevisionSimpleIcon,
  TrashIcon,
} from "@/components/ui/icons";
import { Menu, MenuItem, MenuLink, MenuSeparator } from "@/components/ui/Menu";
import { api, places, type QueueSummary } from "@/lib/api";
import { appUrl } from "@/lib/storage";
import { QueueStatusTag, QueueTicket } from "./QueueTicket";

// Opened now and then: its sheet loads after the page is usable.
const QueueSettings = dynamic(() => import("./QueueSettings").then((m) => m.QueueSettings), { ssr: false });

/** One queue on the dashboard: how it is going, who is at each desk, and what staff do with it. */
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
  const confirm = useConfirm();
  const [busyAction, setBusyAction] = useState<"status" | "archive" | null>(null);
  const busy = busyAction !== null;
  const [error, setError] = useState<unknown>();
  const [settings, setSettings] = useState(false);

  async function run(key: "status" | "archive", action: () => Promise<unknown>, done: string) {
    setBusyAction(key);
    setError(undefined);
    try {
      await action();
      toast.success(done);
      await onChanged();
    } catch (e) {
      setError(e);
    } finally {
      setBusyAction(null);
    }
  }

  async function archive() {
    const yes = await confirm({
      title: t("archiveTitle", { name: queue.name }),
      body: t("archiveBody"),
      action: t("archive"),
      danger: true,
    });
    if (yes)
      await run("archive", () => places.archiveQueue(csrfToken, queue.code), t("archived", { name: queue.name }));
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
    <>
      <QueueTicket letter={queue.prefix} status={queue.status} waiting={queue.waiting}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-xl leading-tight font-semibold tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-2xl">
              {queue.name}
            </h3>
            <p className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm text-fg-muted tabular-nums">
              <QueueStatusTag status={queue.status} label={t(`status${queue.status}`)} />
              <span className="font-mono tracking-wider">{queue.code}</span>
              {queue.viewers > 0 && <span>{t("viewers", { count: queue.viewers })}</span>}
            </p>
          </div>
          <Menu
            trigger={
              <button
                type="button"
                className="icon-btn -mt-2 -mr-2"
                aria-label={t("moreActions", { name: queue.name })}
              >
                {busyAction === "archive" ? <Spinner /> : <DotsThreeIcon size={24} weight="bold" />}
              </button>
            }
          >
            <MenuLink icon={<TelevisionSimpleIcon size={20} />} href={`/display/${queue.code}`}>
              {t("tv")}
            </MenuLink>
            <MenuItem
              icon={<CopyIcon size={20} />}
              onSelect={async () => {
                await navigator.clipboard.writeText(appUrl(`/join/${queue.code}`));
                toast.success(t("customerLinkCopied"));
              }}
            >
              {t("copyCustomerLink")}
            </MenuItem>
            {canManage && (
              <>
                <MenuSeparator />
                <MenuItem icon={<GearSixIcon size={20} />} onSelect={() => setSettings(true)}>
                  {t("queueSettings")}
                </MenuItem>
                <MenuItem icon={<TrashIcon size={20} />} danger disabled={busy} onSelect={archive}>
                  {t("archive")}
                </MenuItem>
              </>
            )}
          </Menu>
        </div>

        <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm text-fg-muted tabular-nums">
          <span className="inline-flex items-baseline gap-2">
            <span className="sr-only">{t("waiting", { count: queue.waiting })}</span>
            <NumberFlow
              aria-hidden
              value={queue.waiting}
              className="font-display text-4xl leading-none font-bold text-fg tabular-nums"
            />
            <span aria-hidden>{t("metricWaiting").toLowerCase()}</span>
          </span>
          <span>{t("servedToday", { count: queue.servedToday })}</span>
          {paceMinutes !== null && <span>{t("pace", { minutes: paceMinutes })}</span>}
        </p>

        {desks.length > 0 ? (
          <ul
            className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-5 border-t border-hairline"
            aria-label={t("desksNow")}
          >
            {desks.map((desk, i) => (
              <li key={`${desk.name}-${i}`} className="min-w-0 border-b border-hairline py-2.5">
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
            <p className="flex flex-wrap items-center justify-between gap-x-4 border-y border-hairline py-1.5 text-sm text-fg-muted">
              <span className="py-1.5">{t("desksEmpty")}</span>
              <button
                type="button"
                className="min-h-11 font-semibold text-accent underline-offset-4 hover:underline"
                onClick={() => setSettings(true)}
              >
                {t("desksSetUp")}
              </button>
            </p>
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
            onClick={() =>
              run(
                "status",
                () => api.queueStatus(queue.code, { csrfToken }, open ? "pause" : "open"),
                t(open ? "queuePaused" : "queueOpened", { name: queue.name }),
              )
            }
          >
            {busyAction === "status" ? (
              <Spinner className="size-4" />
            ) : open ? (
              <PauseIcon size={16} />
            ) : (
              <PlayIcon size={16} />
            )}
            {open ? t("pauseQueue") : t("openQueue")}
          </button>
          <Link href={`/poster/${queue.code}`} className="btn btn-quiet min-h-11">
            <QrCodeIcon size={16} />
            {t("poster")}
          </Link>
        </div>
        <ErrorNote error={error} />
      </QueueTicket>
      {canManage && (
        <QueueSettings
          queue={queue}
          csrfToken={csrfToken}
          open={settings}
          onOpenChange={setSettings}
          onChanged={onChanged}
        />
      )}
    </>
  );
}
