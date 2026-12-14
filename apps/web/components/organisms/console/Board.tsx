"use client";

import { useLocale, useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useState } from "react";
import { Wordmark } from "@/components/atoms/Mark";
import { ErrorNote } from "@/components/molecules/ErrorNote";
import { LoadingStatus } from "@/components/atoms/Skeleton";
import { api } from "@/lib/api";
import { appUrl } from "@/lib/storage";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

/** A wall clock for the board. Updates once a minute, on the minute. */
function Clock() {
  const locale = useLocale();
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    let timer: number;
    const tick = () => {
      setNow(new Date());
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000));
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <time className="font-mono text-[2.6vh] text-snow/60 tabular-nums" suppressHydrationWarning>
      {now?.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
    </time>
  );
}

/** The TV board: readable from six meters, no login, no interaction. */
export function Board({ code }: { code: string }) {
  const t = useTranslations("display");
  const tp = useTranslations("poster");
  const tc = useTranslations("common");
  const load = useCallback(() => api.board(code), [code]);
  const { data: board, error, refresh } = useLatest(load);
  const [joinUrl, setJoinUrl] = useState("");
  const [liveAvgSeconds, setLiveAvgSeconds] = useState<number>();

  useEffect(() => {
    refresh();
    setJoinUrl(appUrl(`/join/${code.toUpperCase()}`));
  }, [code, refresh]);
  const connected = useQueueStream(board?.queueId, () => refresh(), {
    role: "display",
    onStats: (stats) => setLiveAvgSeconds(stats.averageServiceSeconds),
  });

  const loading = !board && !error;
  const current = board?.nowServing[0];
  const callKey = current ? `${current.number}-${current.calledAt}` : "none";
  const avgSeconds = liveAvgSeconds ?? board?.averageServiceSeconds;
  const estimatedMinutes =
    avgSeconds && board && board.waiting.length > 0
      ? Math.max(1, Math.round((avgSeconds * board.waiting.length) / 60))
      : null;
  return (
    <main className={`grid min-h-dvh grid-cols-[1.6fr_1fr] bg-ink text-snow ${loading ? "skeleton-dark" : ""}`}>
      <LoadingStatus loading={loading} label={tc("loading")} />
      <section className="relative isolate flex flex-col justify-between overflow-hidden p-[4vh_4vw]">
        <div className="aurora" aria-hidden />
        <div className="flex items-center justify-between">
          <Wordmark className="text-snow" />
          <span className="flex items-center gap-3">
            <span className={connected ? "live-dot text-cobalt-lift" : "live-dot text-snow/40"} aria-hidden />
            <Clock />
          </span>
        </div>
        <div>
          <p className="text-[3vh] font-medium tracking-[0.12em] text-cobalt-lift uppercase">{t("nowServing")}</p>
          {loading ? (
            <div className="mt-[2vh] grid gap-[2vh]" aria-busy="true" aria-hidden="true">
              <div className="sk h-[24vh] w-[42vh] max-w-full rounded-xl" />
              <div className="sk h-[4vh] w-[22vh]" />
            </div>
          ) : current ? (
            <div key={callKey} className="relative">
              {/* A cobalt pulse behind every new call, so it is noticed from across the room. */}
              <span className="pulse-ring -top-[10vh] -left-[10vh] h-[50vh] w-[50vh]" aria-hidden />
              <div className="overflow-hidden">
                <div className="ticket-number roll-in text-[clamp(8rem,30vh,24rem)]">{current.number}</div>
              </div>
              {current.desk && <p className="stagger mt-[2vh] text-[4vh] font-semibold">{current.desk}</p>}
            </div>
          ) : (
            <div className="ticket-number text-[clamp(8rem,30vh,24rem)] opacity-30">···</div>
          )}
        </div>
        {loading ? (
          <div className="flex gap-[3vw]" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="sk h-[4vh] w-[10vh]" />
            ))}
          </div>
        ) : (
          <ul className="flex gap-[3vw] text-[4vh] font-semibold text-snow/60">
            {board?.nowServing.slice(1, 5).map((c) => (
              <li key={`${c.number}-${c.calledAt}`} className="row-in font-display">
                {c.number}
              </li>
            ))}
          </ul>
        )}
        {error ? <ErrorNote error={error} onRetry={refresh} /> : null}
      </section>
      <aside className="flex flex-col justify-between bg-[#151d31] p-[4vh_3vw]">
        <div>
          <p className="text-[2.6vh] font-medium tracking-[0.12em] text-snow/60 uppercase">{t("next")}</p>
          {loading ? (
            <div className="mt-[2vh] grid gap-[1.4vh]" aria-busy="true" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="sk h-[5.5vh] w-[14vh]" style={{ opacity: 1 - i * 0.15 }} />
              ))}
            </div>
          ) : (
            <ul className="mt-[2vh] grid gap-[1.2vh]">
              {board?.waiting.slice(0, 6).map((n, i) => (
                <li
                  key={n}
                  className="row-in font-display text-[6vh] leading-none font-bold"
                  style={{ opacity: 1 - i * 0.12 }}
                >
                  {n}
                </li>
              ))}
              {board && board.waiting.length === 0 && <li className="text-[3vh] text-snow/60">{t("empty")}</li>}
            </ul>
          )}
          {estimatedMinutes !== null && (
            <p className="mt-[2.5vh] font-mono text-[2.2vh] text-cobalt-lift tabular-nums">
              {t("estimatedWait", { minutes: estimatedMinutes })}
            </p>
          )}
        </div>
        {loading ? (
          <div className="flex items-center gap-[2vw]" aria-hidden="true">
            <div className="sk h-[18vh] w-[18vh] rounded-md" />
            <div className="grid gap-[1vh]">
              <div className="sk h-[2.4vh] w-[18vh]" />
              <div className="sk h-[3vh] w-[12vh]" />
            </div>
          </div>
        ) : (
          joinUrl &&
          board && (
            <div className="flex items-center gap-[2vw]">
              <div className="rounded-md bg-white p-[1.2vh]">
                <QRCodeSVG
                  title={tp("qrCode", { queue: board.name })}
                  value={joinUrl}
                  size={160}
                  marginSize={0}
                  style={{ width: "16vh", height: "16vh" }}
                />
              </div>
              <div>
                <p className="text-[2.4vh] font-semibold">{t("join")}</p>
                <p className="mt-1 font-mono text-[3vh] tracking-widest text-cobalt-lift">{board.code}</p>
              </div>
            </div>
          )
        )}
      </aside>
    </main>
  );
}
