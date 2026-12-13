"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { LineDots } from "@/components/LineDots";
import { startNavigationProgress } from "@/components/NavigationProgress";
import { JoinSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { api, ApiError, newIdempotencyKey } from "@/lib/api";
import { myTickets } from "@/lib/storage";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

export default function JoinPage() {
  const { code } = useParams<{ code: string }>();
  const t = useTranslations("join");
  const tc = useTranslations("common");
  const router = useRouter();
  const load = useCallback(() => api.board(code), [code]);
  const { data: board, error, refresh } = useLatest(load);
  const [firstName, setFirstName] = useState("");
  const [busy, setBusy] = useState(false);
  const [crowded, setCrowded] = useState(false);
  const [takeError, setTakeError] = useState<unknown>();
  const [existing, setExisting] = useState<{ token: string; number: string } | null>(null);
  // One key per visit to this page: a double tap or a retry returns the same ticket.
  const idempotencyKey = useRef(newIdempotencyKey());
  const onPage = useRef(true);

  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
    };
  }, []);

  useEffect(() => {
    refresh();
    setExisting(myTickets.get(code.toUpperCase()));
  }, [code, refresh]);
  useQueueStream(board?.queueId, () => refresh());

  /**
   * Everyone on the venue's Wi-Fi shares one address, so a full room can reach the ticket limit. The page
   * then tries again by itself for about a minute. The key stays the same, so it can't take two tickets.
   */
  async function takePatiently() {
    for (let tries = 1; onPage.current; tries++) {
      try {
        return await api.takeTicket(code, idempotencyKey.current, firstName);
      } catch (e) {
        if (!(e instanceof ApiError) || e.code !== "RATE_LIMITED" || tries === 12) throw e;
        setCrowded(true);
        await new Promise((resolve) => setTimeout(resolve, 4_000 + Math.random() * 3_000));
      }
    }
  }

  async function take(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setTakeError(undefined);
    try {
      const ticket = await takePatiently();
      if (!ticket) return;
      myTickets.set(ticket.queueCode, { token: ticket.token, number: ticket.number });
      startNavigationProgress();
      router.push(`/t/${ticket.token}`);
    } catch (e) {
      setTakeError(e);
      setBusy(false);
      setCrowded(false);
    }
  }

  const estimatedMinutes =
    board?.averageServiceSeconds && board.waiting.length > 0
      ? Math.max(1, Math.round((board.averageServiceSeconds * board.waiting.length) / 60))
      : null;

  return (
    <>
      <Header account={false} menu={false} />
      <main className="relative isolate mx-auto w-full max-w-md px-5 pb-20">
        <div className="aurora opacity-60" aria-hidden />
        <ErrorNote error={error} onRetry={refresh} />
        {!board && !error && <JoinSkeleton label={tc("loading")} />}
        {board && (
          <div className="stagger">
            <p
              className="mt-6 inline-flex items-center gap-2 font-mono text-sm text-fg-muted"
              style={{ "--i": 0 } as React.CSSProperties}
            >
              <span className="live-dot text-accent" aria-hidden />
              {board.code}
            </p>
            <h1
              className="mt-2 text-[clamp(2.25rem,9vw,3rem)] leading-[1.05] font-semibold tracking-[-0.035em]"
              style={{ "--i": 1 } as React.CSSProperties}
            >
              {board.name}
            </h1>
            <div style={{ "--i": 2 } as React.CSSProperties}>
              <p className="mt-3 text-lg text-fg-muted">{t("status", { count: board.waiting.length })}</p>
              {estimatedMinutes !== null && (
                <p className="mt-1 text-sm text-fg-muted tabular-nums">
                  {t("estimatedWait", { minutes: estimatedMinutes })}
                </p>
              )}
              <div className="mt-4">
                <LineDots ahead={board.waiting.length} label={t("status", { count: board.waiting.length })} />
              </div>
            </div>

            {existing && (
              <div className="mt-6 rounded-md bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]">
                <p>{t("existing", { number: existing.number })}</p>
                <Link href={`/t/${existing.token}`} className="btn btn-quiet mt-3">
                  {t("openTicket")}
                </Link>
              </div>
            )}

            {board.status === "OPEN" ? (
              <form onSubmit={take} className="mt-8 grid gap-5" style={{ "--i": 3 } as React.CSSProperties}>
                <label className="grid gap-2">
                  <span className="font-medium">{t("firstName")}</span>
                  <input
                    className="field"
                    maxLength={30}
                    // oxlint-disable-next-line jsx-a11y/autocomplete-valid -- "given-name" is a standard value.
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                  <span className="text-sm text-fg-muted">{t("firstNameHint")}</span>
                </label>
                <ErrorNote error={takeError} />
                <p
                  role="status"
                  className={
                    crowded ? "rounded-md bg-surface p-4 text-sm shadow-[inset_0_0_0_1px_var(--hairline)]" : "sr-only"
                  }
                >
                  {crowded && t("crowded")}
                </p>
                <button className="btn btn-primary min-h-14 text-lg" disabled={busy} aria-busy={busy}>
                  {busy && <Spinner />}
                  {busy ? t("taking") : t("take")}{" "}
                  {!busy && (
                    <span className="arrow" aria-hidden>
                      →
                    </span>
                  )}
                </button>
              </form>
            ) : (
              <p
                className="mt-8 rounded-md bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]"
                style={{ "--i": 3 } as React.CSSProperties}
              >
                {t("closed")}
              </p>
            )}
          </div>
        )}
      </main>
    </>
  );
}
