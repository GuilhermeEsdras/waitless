"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { LineDots } from "@/components/LineDots";
import { PushToggle } from "@/components/PushToggle";
import { TicketSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { Ticket, type TicketState } from "@/components/Ticket";
import { ApiError, api, type TicketStatus, type TicketView } from "@/lib/api";
import { appUrl, myTickets, ticketCache } from "@/lib/storage";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

const STATE: Record<TicketStatus, TicketState> = {
  WAITING: "waiting",
  CALLED: "called",
  SERVED: "served",
  NO_SHOW: "noShow",
  CANCELLED: "cancelled",
};

function chime() {
  try {
    const audio = new AudioContext();
    [0, 0.18].forEach((delay, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = i === 0 ? 880 : 1320;
      gain.gain.setValueAtTime(0.0001, audio.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + delay + 0.5);
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + delay);
      osc.stop(audio.currentTime + delay + 0.55);
    });
  } catch {
    // Sound is a bonus: some browsers block it until the page is tapped.
  }
}

export default function TicketPage() {
  const { token } = useParams<{ token: string }>();
  const t = useTranslations("ticket");
  const tc = useTranslations("common");
  const load = useCallback(() => api.ticket(token), [token]);
  const { data: ticket, error, refresh } = useLatest(load);
  const [cached, setCached] = useState<TicketView | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<unknown>();
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [liveAvgSeconds, setLiveAvgSeconds] = useState<number>();
  const previous = useRef<TicketStatus | undefined>(undefined);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    setCached(ticketCache.get<TicketView>(token));
    refresh();
  }, [token, refresh]);

  useEffect(() => {
    if (!ticket) return;
    if (ticket.status === "WAITING" || ticket.status === "CALLED") {
      ticketCache.set(token, ticket);
      setCached(ticket);
      const existing = myTickets.get(ticket.queueCode);
      if (!existing || existing.token !== token || existing.number !== ticket.number) {
        myTickets.set(ticket.queueCode, { token, number: ticket.number });
      }
    } else {
      myTickets.clear(ticket.queueCode);
      ticketCache.clear(token);
      setCached(null);
    }
  }, [token, ticket]);

  const active = ticket ?? (error instanceof ApiError && error.code === "NETWORK" ? cached : undefined);
  const connected = useQueueStream(active?.queueId, () => refresh(), {
    onStats: (stats) => setLiveAvgSeconds(stats.averageServiceSeconds),
  });

  // "You're up": vibrate and chime once, when the status changes to CALLED.
  useEffect(() => {
    if (!ticket) return;
    if (ticket.status === "CALLED" && previous.current && previous.current !== "CALLED") {
      navigator.vibrate?.([300, 120, 300]);
      chime();
    }
    previous.current = ticket.status;
  }, [ticket]);

  // Keep the screen on while waiting, so the update is seen without unlocking.
  useEffect(() => {
    if (active?.status !== "WAITING" && active?.status !== "CALLED") return;
    let lock: WakeLockSentinel | undefined;
    navigator.wakeLock
      ?.request("screen")
      .then((l) => (lock = l))
      .catch(() => undefined);
    return () => void lock?.release();
  }, [active?.status]);

  async function leave() {
    if (!active || !window.confirm(t("leaveConfirm"))) return;
    setLeaving(true);
    try {
      await api.leave(token);
      myTickets.clear(active.queueCode);
      ticketCache.clear(token);
      await refresh();
    } catch (e) {
      setLeaveError(e);
    } finally {
      setLeaving(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(appUrl(`/t/${token}`));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard may be blocked on insecure origins.
    }
  }

  async function shareLink() {
    if (!active || !canShare) return;
    try {
      await navigator.share({
        title: active.queueName,
        text: t("shareText", { number: active.number, queue: active.queueName }),
        url: appUrl(`/t/${token}`),
      });
    } catch {
      // Ignore cancelled share sheet.
    }
  }

  const called = active?.status === "CALLED";
  const showingOfflineCache = !ticket && Boolean(active);
  const avgServiceSeconds = liveAvgSeconds ?? active?.averageServiceSeconds;
  const estimatedMinutes =
    active?.status === "WAITING" && avgServiceSeconds && active.ahead > 0
      ? Math.max(1, Math.round((avgServiceSeconds * active.ahead) / 60))
      : null;

  return (
    <div className={called ? "on-flood text-white" : undefined}>
      {called && <div className="flood" aria-hidden />}
      <Header
        account={false}
        menu={false}
        right={
          active && (
            <span className="flex items-center gap-2 text-sm opacity-80">
              <span
                className={connected && !showingOfflineCache ? "live-dot text-accent" : "live-dot opacity-40"}
                aria-hidden
              />
              {connected && !showingOfflineCache ? tc("live") : tc("offline")}
            </span>
          )
        }
      />
      <main className="mx-auto w-full max-w-md px-5 pb-20">
        {showingOfflineCache ? (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface p-4 text-sm shadow-[inset_0_0_0_1px_var(--hairline)]"
          >
            <span className="text-fg-muted">{t("offlineCached")}</span>
            <button type="button" className="font-semibold text-accent underline underline-offset-4" onClick={refresh}>
              {tc("retry")}
            </button>
          </div>
        ) : (
          <ErrorNote error={error} onRetry={refresh} />
        )}
        {!active && !error && <TicketSkeleton label={tc("loading")} />}
        {active && (
          <>
            <p className="mt-4 text-sm opacity-80">
              {t("queue")}: <span className="font-semibold">{active.queueName}</span>
            </p>
            <div className="print-in mt-4" aria-live="assertive">
              <Ticket
                number={active.number}
                state={STATE[active.status]}
                className={active.status === "WAITING" && active.ahead === 0 ? "breathe" : undefined}
                top={called ? t("calledTitle") : t("yourTicket")}
                ahead={active.status === "WAITING" && active.ahead > 0 ? active.ahead : undefined}
                bottom={
                  active.status === "WAITING" ? (
                    <span>{active.ahead > 0 ? t("aheadLabel") : t("next")}</span>
                  ) : called ? (
                    <span className="text-xl font-semibold">
                      {active.desk ? t("calledBody", { desk: active.desk }) : t("calledBodyNoDesk")}
                    </span>
                  ) : (
                    <span className={active.status === "SERVED" ? "stamp stamp-in text-sm" : undefined}>
                      {active.status === "SERVED"
                        ? t("stamp")
                        : active.status === "NO_SHOW"
                          ? t("noShow")
                          : t("cancelled")}
                    </span>
                  )
                }
              />
            </div>

            {active.status === "WAITING" && (
              <>
                <div className="mt-6">
                  <LineDots ahead={active.ahead} label={t("lineLabel")} />
                </div>
                {estimatedMinutes !== null && (
                  <p className="mt-4 text-sm font-medium text-fg-muted tabular-nums">
                    {t("estimatedWait", { minutes: estimatedMinutes })}
                  </p>
                )}
                {active.queueStatus === "PAUSED" && <p className="mt-4 font-medium">{t("paused")}</p>}
                {!showingOfflineCache && <PushToggle token={token} />}
                <p className="mt-6 text-fg-muted">{t("waiting")}</p>
                <p className="mt-2 text-sm text-fg-muted">{t("saveLink")}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" className="btn btn-quiet min-h-10 px-4 text-sm" onClick={copyLink}>
                    {copied ? t("linkCopied") : t("copyLink")}
                  </button>
                  {canShare && (
                    <button type="button" className="btn btn-quiet min-h-10 px-4 text-sm" onClick={shareLink}>
                      {t("shareLink")}
                    </button>
                  )}
                </div>
                <span className="sr-only" aria-live="polite">
                  {copied ? t("linkCopied") : ""}
                </span>
                <ErrorNote error={leaveError} />
                <button
                  type="button"
                  className="btn btn-quiet mt-6 w-full"
                  disabled={leaving || showingOfflineCache}
                  aria-busy={leaving}
                  onClick={leave}
                >
                  {leaving && <Spinner />}
                  {leaving ? t("leaving") : t("leave")}
                </button>
              </>
            )}
            {active.status === "SERVED" && <p className="stagger mt-6 text-lg">{t("served")}</p>}
            {["SERVED", "NO_SHOW", "CANCELLED"].includes(active.status) && (
              <Link href={`/join/${active.queueCode}`} className="btn btn-quiet mt-8 w-full">
                {t("newTicket")}
              </Link>
            )}
          </>
        )}
      </main>
    </div>
  );
}
