"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { LineDots } from "@/components/LineDots";
import { Ticket, type TicketState } from "@/components/Ticket";
import { api, type TicketStatus } from "@/lib/api";
import { myTickets } from "@/lib/storage";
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
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<unknown>();
  const previous = useRef<TicketStatus | undefined>(undefined);

  useEffect(() => {
    refresh();
  }, [refresh]);
  const connected = useQueueStream(ticket?.queueId, () => refresh());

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
    if (ticket?.status !== "WAITING" && ticket?.status !== "CALLED") return;
    let lock: WakeLockSentinel | undefined;
    navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => undefined);
    return () => void lock?.release();
  }, [ticket?.status]);

  async function leave() {
    if (!ticket || !window.confirm(t("leaveConfirm"))) return;
    setLeaving(true);
    try {
      await api.leave(token);
      myTickets.clear(ticket.queueCode);
      await refresh();
    } catch (e) {
      setLeaveError(e);
    } finally {
      setLeaving(false);
    }
  }

  const called = ticket?.status === "CALLED";
  return (
    <div className={called ? "on-flood text-white" : undefined}>
      {called && <div className="flood" aria-hidden />}
      <Header
        account={false}
        menu={false}
        right={
          ticket && (
            <span className="flex items-center gap-2 text-sm opacity-80">
              <span className={connected ? "live-dot text-accent" : "live-dot opacity-40"} aria-hidden />
              {connected ? tc("live") : tc("offline")}
            </span>
          )
        }
      />
      <main className="mx-auto w-full max-w-md px-5 pb-20">
        <ErrorNote error={error} onRetry={refresh} />
        {ticket && (
          <>
            <p className="mt-4 text-sm opacity-80">
              {t("queue")}: <span className="font-semibold">{ticket.queueName}</span>
            </p>
            <div className="print-in mt-4" aria-live="assertive">
              <Ticket
                number={ticket.number}
                state={STATE[ticket.status]}
                className={ticket.status === "WAITING" && ticket.ahead === 0 ? "breathe" : undefined}
                top={called ? t("calledTitle") : t("yourTicket")}
                ahead={ticket.status === "WAITING" && ticket.ahead > 0 ? ticket.ahead : undefined}
                bottom={
                  ticket.status === "WAITING" ? (
                    <span>{ticket.ahead > 0 ? t("aheadLabel") : t("next")}</span>
                  ) : called ? (
                    <span className="text-xl font-semibold">
                      {ticket.desk ? t("calledBody", { desk: ticket.desk }) : t("calledBodyNoDesk")}
                    </span>
                  ) : (
                    <span className={ticket.status === "SERVED" ? "stamp stamp-in text-sm" : undefined}>
                      {ticket.status === "SERVED" ? t("stamp") : ticket.status === "NO_SHOW" ? t("noShow") : t("cancelled")}
                    </span>
                  )
                }
              />
            </div>

            {ticket.status === "WAITING" && (
              <>
                <div className="mt-6">
                  <LineDots ahead={ticket.ahead} label={t("lineLabel")} />
                </div>
                {ticket.queueStatus === "PAUSED" && <p className="mt-4 font-medium">{t("paused")}</p>}
                <p className="mt-6 text-fg-muted">{t("waiting")}</p>
                <p className="mt-2 text-sm text-fg-muted">{t("saveLink")}</p>
                <ErrorNote error={leaveError} />
                <button type="button" className="btn btn-quiet mt-6 w-full" disabled={leaving} onClick={leave}>
                  {leaving ? t("leaving") : t("leave")}
                </button>
              </>
            )}
            {ticket.status === "SERVED" && <p className="stagger mt-6 text-lg">{t("served")}</p>}
            {["SERVED", "NO_SHOW", "CANCELLED"].includes(ticket.status) && (
              <Link href={`/join/${ticket.queueCode}`} className="btn btn-quiet mt-8 w-full">
                {t("newTicket")}
              </Link>
            )}
          </>
        )}
      </main>
    </div>
  );
}
