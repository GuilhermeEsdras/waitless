"use client";

import NumberFlow from "@number-flow/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Screens } from "@/components/console/Screens";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { ApiError, api, auth, newIdempotencyKey, type StaffAuth } from "@/lib/api";
import { staffKeys } from "@/lib/storage";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

/** The staff console. "Call next" happens hundreds of times a day, so it is big, fast and plain. */
export default function ConsolePage() {
  const { code: rawCode } = useParams<{ code: string }>();
  const code = rawCode.toUpperCase();
  const t = useTranslations("console");
  // undefined while deciding; null when there is neither a staff link nor a session.
  const [access, setAccess] = useState<StaffAuth | null>();
  const [signedIn, setSignedIn] = useState(false);
  const [desk, setDesk] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  const [walkInName, setWalkInName] = useState("");
  const callKey = useRef(newIdempotencyKey());

  // A staff link's key arrives in the URL fragment once (never sent to any server), then lives on
  // this device. Without one, a signed-in member of the queue's business runs it with their session.
  useEffect(() => {
    const fromHash = new URLSearchParams(window.location.hash.slice(1)).get("key");
    if (fromHash) {
      staffKeys.set(code, fromHash);
      history.replaceState(null, "", window.location.pathname);
    }
    setDesk(localStorage.getItem("waitless:desk") ?? "");
    const key = fromHash ?? staffKeys.get(code);
    auth.session().then(
      (session) => {
        setSignedIn(Boolean(session.account));
        setAccess(key ? { staffKey: key } : session.account ? { csrfToken: session.csrfToken } : null);
      },
      () => setAccess(key ? { staffKey: key } : null),
    );
  }, [code]);

  const load = useCallback(() => {
    if (!access) return Promise.reject(new ApiError("STAFF_KEY_INVALID"));
    return api.console(code, access);
  }, [code, access]);
  const { data, error, refresh } = useLatest(load);
  useEffect(() => {
    if (access !== undefined) refresh();
  }, [access, refresh]);
  const connected = useQueueStream(data?.board.queueId, () => refresh());

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setActionError(undefined);
    try {
      await action();
      await refresh();
    } catch (e) {
      setActionError(e);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const callNext = () =>
    run(async () => {
      await api.callNext(code, access!, callKey.current, desk || undefined);
      callKey.current = newIdempotencyKey();
    });

  if (access === undefined || (access && !data && !error)) return <Header />;
  const board = data?.board;
  const current = board?.nowServing[0];

  return (
    <>
      <Header
        right={
          board && (
            <span className="flex items-center gap-2 text-sm text-fg-muted">
              <span className={connected ? "live-dot text-accent" : "live-dot opacity-40"} aria-hidden />
              {t(`status${board.status}`)}
            </span>
          )
        }
      />
      <main className="mx-auto grid w-full max-w-3xl gap-6 px-5 pb-20">
        <ErrorNote error={error} onRetry={refresh} />
        {error instanceof ApiError && error.code === "STAFF_KEY_INVALID" && !signedIn && (
          <Link href="/signin" className="btn btn-primary w-fit">
            {t("signIn")} <span className="arrow" aria-hidden>→</span>
          </Link>
        )}
        {board && (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-3xl font-semibold tracking-[-0.03em]">{board.name}</h1>
              <span className="flex items-baseline gap-4">
                {signedIn && (
                  <Link href="/app" className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg">
                    {t("places")}
                  </Link>
                )}
                <Link href={`/poster/${board.code}`} className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg">
                  {t("poster")}
                </Link>
                <span className="font-mono text-fg-muted">{board.code}</span>
              </span>
            </div>

            {data.guest && (
              <section className="rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
                <h2 className="font-semibold">{t("guestTitle")}</h2>
                <p className="mt-1 text-sm text-fg-muted">{t("guestBody")}</p>
                <Link href="/app" className="btn btn-quiet mt-4">
                  {t("guestAction")}
                </Link>
              </section>
            )}

            <section className="grid gap-4 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
              <div className="flex items-center justify-between">
                <h2 className="font-medium text-fg-muted">{t("nowServing")}</h2>
                <p className="text-sm text-fg-muted">{t("servedToday", { count: board.servedToday })}</p>
              </div>
              <div className="overflow-hidden">
                <p key={current ? `${current.number}-${current.calledAt}` : "none"} className="ticket-number roll-in text-[clamp(4rem,18vw,7rem)]">
                  {current?.number ?? "···"}
                </p>
              </div>
              {current && (
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.ticketAction(code, access!, current.number, "serve"))}>
                    {t("served")}
                  </button>
                  <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.ticketAction(code, access!, current.number, "recall"))}>
                    {t("recall")}
                  </button>
                  <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.ticketAction(code, access!, current.number, "no-show"))}>
                    {t("noShow")}
                  </button>
                </div>
              )}
              <button
                className="btn btn-primary min-h-20 text-2xl"
                disabled={busy || board.waiting.length === 0}
                onClick={callNext}
              >
                {board.waiting.length === 0 ? t("nobodyWaiting") : busy ? t("calling") : `${t("callNext")} · ${board.waiting[0]}`}
              </button>
              <ErrorNote error={actionError} />
              <label className="flex items-center gap-3 text-sm">
                <span className="text-fg-muted">{t("desk")}</span>
                <input
                  className="field min-h-10 max-w-48"
                  maxLength={20}
                  value={desk}
                  placeholder={t("deskPlaceholder")}
                  onChange={(e) => {
                    setDesk(e.target.value);
                    localStorage.setItem("waitless:desk", e.target.value);
                  }}
                />
              </label>
            </section>

            <section>
              <h2 className="text-lg font-semibold">
                {t("waitingList")} · <NumberFlow value={data.waiting.length} />
              </h2>
              {data.waiting.length === 0 ? (
                <p className="mt-3 text-fg-muted">{t("empty")}</p>
              ) : (
                <ul className="mt-3 divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
                  {data.waiting.map((w) => (
                    <li key={w.number} className="row-in flex items-center justify-between gap-3 px-5 py-3">
                      <span className="font-display text-3xl font-bold">{w.number}</span>
                      <span className="flex-1 truncate text-fg-muted">{w.firstName}</span>
                      <button
                        className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
                        disabled={busy}
                        onClick={() => run(() => api.ticketAction(code, access!, w.number, "cancel"))}
                      >
                        {t("remove")}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  const ticket = await api.walkIn(code, access!, newIdempotencyKey(), walkInName);
                  setWalkInName("");
                  setNotice(t("walkInAdded", { number: ticket.number }));
                });
              }}
            >
              <label className="grid flex-1 gap-2">
                <span className="font-medium">{t("walkIn")}</span>
                <input className="field" maxLength={30} value={walkInName} placeholder={t("walkInName")} onChange={(e) => setWalkInName(e.target.value)} />
              </label>
              <button className="btn btn-quiet" disabled={busy || board.status !== "OPEN"}>
                {t("walkInAdd")}
              </button>
              {notice && (
                <p key={notice} role="status" className="row-in w-full text-sm text-fg-muted">
                  {notice}
                </p>
              )}
            </form>

            <div className="flex flex-wrap gap-3 border-t border-hairline pt-6">
              {board.status === "OPEN" ? (
                <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.queueStatus(code, access!, "pause"))}>
                  {t("pause")}
                </button>
              ) : (
                <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.queueStatus(code, access!, "open"))}>
                  {t("resume")}
                </button>
              )}
              {board.status !== "CLOSED" && (
                <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.queueStatus(code, access!, "close"))}>
                  {t("close")}
                </button>
              )}
            </div>

            <Screens code={code} access={access!} />
          </>
        )}
      </main>
    </>
  );
}
