"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { api, newIdempotencyKey } from "@/lib/api";
import { myTickets } from "@/lib/storage";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

export default function JoinPage() {
  const { code } = useParams<{ code: string }>();
  const t = useTranslations("join");
  const router = useRouter();
  const load = useCallback(() => api.board(code), [code]);
  const { data: board, error, refresh } = useLatest(load);
  const [firstName, setFirstName] = useState("");
  const [busy, setBusy] = useState(false);
  const [takeError, setTakeError] = useState<unknown>();
  const [existing, setExisting] = useState<{ token: string; number: string } | null>(null);
  // One key per visit to this page: a double tap or a retry returns the same ticket.
  const idempotencyKey = useRef(newIdempotencyKey());

  useEffect(() => {
    refresh();
    setExisting(myTickets.get(code.toUpperCase()));
  }, [code, refresh]);
  useQueueStream(board?.queueId, () => refresh());

  async function take(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setTakeError(undefined);
    try {
      const ticket = await api.takeTicket(code, idempotencyKey.current, firstName);
      myTickets.set(ticket.queueCode, { token: ticket.token, number: ticket.number });
      router.push(`/t/${ticket.token}`);
    } catch (e) {
      setTakeError(e);
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-md px-5 pb-20">
        <ErrorNote error={error} onRetry={refresh} />
        {board && (
          <>
            <p className="mt-6 font-mono text-sm text-fg-muted">{board.code}</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em]">{board.name}</h1>
            <p className="mt-3 text-lg text-fg-muted">{t("status", { count: board.waiting.length })}</p>

            {existing && (
              <div className="mt-6 rounded-md bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]">
                <p>{t("existing", { number: existing.number })}</p>
                <Link href={`/t/${existing.token}`} className="btn btn-quiet mt-3">
                  {t("openTicket")}
                </Link>
              </div>
            )}

            {board.status === "OPEN" ? (
              <form onSubmit={take} className="mt-8 grid gap-5">
                <label className="grid gap-2">
                  <span className="font-medium">{t("firstName")}</span>
                  <input
                    className="field"
                    maxLength={30}
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                  <span className="text-sm text-fg-muted">{t("firstNameHint")}</span>
                </label>
                <ErrorNote error={takeError} />
                <button className="btn btn-primary min-h-14 text-lg" disabled={busy}>
                  {busy ? t("taking") : t("take")}
                </button>
              </form>
            ) : (
              <p className="mt-8 rounded-md bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]">{t("closed")}</p>
            )}
          </>
        )}
      </main>
    </>
  );
}
