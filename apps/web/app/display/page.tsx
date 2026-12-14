"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/atoms/Mark";
import { Board } from "@/components/organisms/console/Board";
import { ApiError, displays } from "@/lib/api";
import { displayToken } from "@/lib/storage";

type Screen = { kind: "starting" } | { kind: "pairing"; code: string } | { kind: "paired"; queueCode: string };

// While waiting, the TV asks every 2 s whether staff typed its code. Once paired it checks in once
// a minute, so an unpaired TV returns to its code within a minute.
const WAITING_POLL_MS = 2_000;
const PAIRED_POLL_MS = 60_000;
const OFFLINE_RETRY_MS = 10_000;

/**
 * The TV's entry point: no login and no staff key. It shows a short code until someone types it in
 * a queue's console, then shows that queue's board. The token stays in local storage, so a reload
 * or a power cut brings back the same board.
 */
export default function PairDisplayPage() {
  const t = useTranslations("display");
  const [screen, setScreen] = useState<Screen>({ kind: "starting" });
  const [offline, setOffline] = useState(false);
  const timer = useRef<number>(undefined);

  useEffect(() => {
    let stopped = false;
    const later = (ms: number) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(check, ms);
    };

    async function check() {
      if (stopped) return;
      try {
        let token = displayToken.get();
        if (!token) {
          const started = await displays.start();
          if (stopped) return;
          token = started.token;
          displayToken.set(token);
        }
        const state = await displays.current(token);
        if (stopped) return;
        setOffline(false);
        if (state.paired && state.queueCode) {
          setScreen({ kind: "paired", queueCode: state.queueCode });
          later(PAIRED_POLL_MS);
        } else {
          setScreen({ kind: "pairing", code: state.pairingCode ?? "" });
          later(WAITING_POLL_MS);
        }
      } catch (e) {
        if (stopped) return;
        if (e instanceof ApiError && e.code === "DISPLAY_NOT_FOUND") {
          // Unpaired, or the code expired: start over with a fresh code right away.
          displayToken.clear();
          later(0);
        } else {
          // Keep showing the last screen through a network blip.
          setOffline(true);
          later(OFFLINE_RETRY_MS);
        }
      }
    }

    check();
    return () => {
      stopped = true;
      window.clearTimeout(timer.current);
    };
  }, []);

  if (screen.kind === "paired") return <Board code={screen.queueCode} />;

  return (
    <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-ink p-[5vh_5vw] text-snow">
      <div className="aurora" aria-hidden />
      <Wordmark className="absolute top-[4vh] left-[4vw] text-snow" />
      <div className="w-full max-w-[90vw] text-center">
        <h1 className="text-[5vh] font-semibold tracking-[-0.02em]">{t("pairTitle")}</h1>
        {screen.kind === "pairing" ? (
          <>
            <ol className="mx-auto mt-[4vh] grid max-w-[60vw] gap-[1.2vh] text-[2.8vh] text-snow/70">
              <li>1. {t("pairStep1")}</li>
              <li>2. {t("pairStep2")}</li>
            </ol>
            <p
              key={screen.code}
              className="row-in mt-[4vh] font-mono text-[clamp(4rem,18vh,14rem)] leading-none font-bold tracking-[0.12em] text-cobalt-lift"
              aria-label={screen.code.split("").join(" ")}
            >
              {screen.code}
            </p>
            <p className="mt-[4vh] text-[2.2vh] text-snow/60">{t("pairRenew")}</p>
          </>
        ) : (
          <div className="skeleton-dark mt-[4vh] grid place-items-center gap-[3vh]">
            <div className="sk h-[clamp(4rem,16vh,12rem)] w-[min(70vw,36rem)] rounded-xl" aria-hidden="true" />
            <p className="text-[2.8vh] text-snow/60" aria-live="polite">
              {t("pairStarting")}
            </p>
          </div>
        )}
      </div>
      <p className="absolute right-[5vw] bottom-[4vh] left-[5vw] text-center text-[2vh] text-snow/50">
        {offline ? <span className="text-danger">{t("offline")}</span> : t("pairNote")}
      </p>
    </main>
  );
}
