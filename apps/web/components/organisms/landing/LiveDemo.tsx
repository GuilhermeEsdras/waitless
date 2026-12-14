"use client";

import NumberFlow from "@number-flow/react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/atoms/Button";
import { LoadingStatus } from "@/components/atoms/Skeleton";
import { api } from "@/lib/api";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

/**
 * The real demo line, live on the landing page. It connects only once the section is near the
 * viewport, so a visitor who never scrolls this far opens no stream.
 */
export function LiveDemo({ code }: { code: string }) {
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const load = useCallback(() => api.board(code), [code]);
  const { data: board, refresh } = useLatest(load);

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "300px" });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (near) refresh();
  }, [near, refresh]);
  const connected = useQueueStream(near ? board?.queueId : undefined, () => refresh());

  const loading = !board;
  const current = board?.nowServing[0];
  const waiting = board?.waiting ?? [];
  return (
    <section
      ref={root}
      id="live"
      className="reveal relative mx-auto w-full max-w-5xl px-5 py-24"
      aria-labelledby="live-title"
    >
      <div className="relative overflow-hidden rounded-[var(--radius-lg)] bg-ink p-8 text-snow shadow-[var(--shadow-lift)] ring-1 ring-white/10 md:p-12">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-60 [--fg:#f8f9fb]" aria-hidden />
        <div className="relative grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-end">
          <div>
            <p className="flex items-center gap-2 font-mono text-sm text-cobalt-lift">
              <span className={connected ? "live-dot" : "live-dot opacity-40"} aria-hidden />
              {connected ? t("liveEyebrow") : t("liveConnecting")}
            </p>
            <h2
              id="live-title"
              className="mt-4 max-w-[18ch] text-[clamp(2rem,4vw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]"
            >
              {t("liveTitle")}
            </h2>
            <p className="mt-4 max-w-[48ch] text-snow/70">{t("liveBody")}</p>
            <ButtonLink href={`/join/${code}`} className="mt-8">
              {t("tryDemo")}{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
            </ButtonLink>
          </div>

          <div aria-live="polite" className={loading ? "skeleton-dark" : undefined}>
            <LoadingStatus loading={loading} label={tc("loading")} />
            <p className="text-sm font-medium tracking-[0.14em] text-cobalt-lift uppercase">{t("liveServing")}</p>
            <div className="h-[clamp(6rem,14vw,9rem)] overflow-hidden">
              {loading ? (
                <div className="sk mt-2 h-[clamp(4.5rem,11vw,7rem)] w-48" aria-hidden="true" />
              ) : (
                <p key={current?.number ?? "none"} className="ticket-number pop-in text-[clamp(6rem,14vw,9rem)]">
                  {current?.number ?? "···"}
                </p>
              )}
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-6">
              <div>
                <dt className="text-sm text-snow/60">{t("liveWaiting")}</dt>
                <dd className="font-display text-4xl font-bold tabular-nums">
                  {loading ? (
                    <span className="sk mt-1 inline-block h-9 w-12" aria-hidden="true" />
                  ) : (
                    <NumberFlow value={waiting.length} />
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-snow/60">{t("liveServed")}</dt>
                <dd className="font-display text-4xl font-bold tabular-nums">
                  {loading ? (
                    <span className="sk mt-1 inline-block h-9 w-12" aria-hidden="true" />
                  ) : (
                    <NumberFlow value={board?.servedToday ?? 0} />
                  )}
                </dd>
              </div>
            </dl>
            <ul className="mt-5 flex min-h-8 flex-wrap gap-2" aria-hidden>
              {loading
                ? [0, 1, 2].map((i) => <li key={i} className="sk sk-pill h-7 w-14" />)
                : waiting.slice(0, 6).map((number) => (
                    <li key={number} className="row-in rounded-full bg-white/10 px-3 py-1 font-mono text-sm">
                      {number}
                    </li>
                  ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
