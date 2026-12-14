"use client";

import { useTranslations } from "next-intl";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { LineDots } from "@/components/atoms/LineDots";
import { ErrorNote } from "@/components/molecules/ErrorNote";
import { Field } from "@/components/molecules/Field";
import { startNavigationProgress } from "@/components/runtime/NavigationProgress";
import { PageShell } from "@/components/templates/PageShell";
import { JoinSkeleton } from "@/components/templates/PageSkeletons";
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
    <PageShell width="phone" customer glow>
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
              <ButtonLink href={`/t/${existing.token}`} variant="quiet" className="mt-3">
                {t("openTicket")}
              </ButtonLink>
            </div>
          )}

          {board.status === "OPEN" ? (
            <form onSubmit={take} className="mt-8 grid gap-5" style={{ "--i": 3 } as React.CSSProperties}>
              <Field label={t("firstName")} hint={t("firstNameHint")}>
                <Input
                  maxLength={30}
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </Field>
              <ErrorNote error={takeError} />
              <p
                role="status"
                className={
                  crowded ? "rounded-md bg-surface p-4 text-sm shadow-[inset_0_0_0_1px_var(--hairline)]" : "sr-only"
                }
              >
                {crowded && t("crowded")}
              </p>
              <Button type="submit" size="lg" busy={busy}>
                {busy ? t("taking") : t("take")}{" "}
                {!busy && (
                  <span className="arrow" aria-hidden>
                    →
                  </span>
                )}
              </Button>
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
    </PageShell>
  );
}
