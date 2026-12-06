"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Wordmark } from "@/components/Mark";
import { api } from "@/lib/api";
import { appUrl } from "@/lib/storage";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

/** The TV board: readable from six meters, no login, no interaction. */
export default function DisplayPage() {
  const { code } = useParams<{ code: string }>();
  const t = useTranslations("display");
  const load = useCallback(() => api.board(code), [code]);
  const { data: board, error, refresh } = useLatest(load);
  const [joinUrl, setJoinUrl] = useState("");

  useEffect(() => {
    refresh();
    setJoinUrl(appUrl(`/join/${code.toUpperCase()}`));
  }, [code, refresh]);
  useQueueStream(board?.queueId, () => refresh());

  const current = board?.nowServing[0];
  return (
    <main className="grid min-h-dvh grid-cols-[1.6fr_1fr] bg-ink text-snow">
      <section className="relative flex flex-col justify-between overflow-hidden p-[4vh_4vw]">
        <Wordmark className="text-snow" />
        <div>
          <p className="text-[3vh] font-medium uppercase tracking-[0.12em] text-cobalt-lift">{t("nowServing")}</p>
          {current ? (
            <div key={`${current.number}-${current.calledAt}`} className="roll-in">
              <div className="ticket-number text-[clamp(8rem,30vh,24rem)]">{current.number}</div>
              {current.desk && <p className="mt-[2vh] text-[4vh] font-semibold">{current.desk}</p>}
            </div>
          ) : (
            <div className="ticket-number text-[clamp(8rem,30vh,24rem)] opacity-30">···</div>
          )}
        </div>
        <ul className="flex gap-[3vw] text-[4vh] font-semibold text-snow/60">
          {board?.nowServing.slice(1, 5).map((c) => (
            <li key={c.number} className="font-display">
              {c.number}
            </li>
          ))}
        </ul>
        {error ? <ErrorNote error={error} onRetry={refresh} /> : null}
      </section>
      <aside className="flex flex-col justify-between bg-[#151d31] p-[4vh_3vw]">
        <div>
          <p className="text-[2.6vh] font-medium uppercase tracking-[0.12em] text-snow/60">{t("next")}</p>
          <ul className="mt-[2vh] grid gap-[1.2vh]">
            {board?.waiting.slice(0, 6).map((n) => (
              <li key={n} className="font-display text-[6vh] font-bold leading-none">
                {n}
              </li>
            ))}
            {board && board.waiting.length === 0 && <li className="text-[3vh] text-snow/60">{t("empty")}</li>}
          </ul>
        </div>
        {joinUrl && board && (
          <div className="flex items-center gap-[2vw]">
            <div className="rounded-md bg-white p-[1.2vh]">
              <QRCodeSVG value={joinUrl} size={160} marginSize={0} style={{ width: "16vh", height: "16vh" }} />
            </div>
            <div>
              <p className="text-[2.4vh] font-semibold">{t("join")}</p>
              <p className="mt-1 font-mono text-[3vh] tracking-widest text-cobalt-lift">{board.code}</p>
            </div>
          </div>
        )}
      </aside>
    </main>
  );
}
