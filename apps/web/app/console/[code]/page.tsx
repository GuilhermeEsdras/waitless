"use client";

import NumberFlow from "@number-flow/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Screens } from "@/components/console/Screens";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { ConsoleSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { ApiError, api, auth, newIdempotencyKey, type StaffAuth } from "@/lib/api";
import { selectedDesk, staffKeys } from "@/lib/storage";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

/** The staff console. "Call next" happens hundreds of times a day, so it is big, fast and plain. */
export default function ConsolePage() {
  const { code: rawCode } = useParams<{ code: string }>();
  const code = rawCode.toUpperCase();
  const t = useTranslations("console");
  const tc = useTranslations("common");
  const locale = useLocale();
  // undefined while deciding; null when there is neither a staff link nor a session.
  const [access, setAccess] = useState<StaffAuth | null>();
  const [signedIn, setSignedIn] = useState(false);
  const [desk, setDesk] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busy = busyAction !== null;
  const [actionError, setActionError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  const [walkInName, setWalkInName] = useState("");
  const [liveViewers, setLiveViewers] = useState<number>();
  const [liveAvgSeconds, setLiveAvgSeconds] = useState<number>();
  const callKey = useRef(newIdempotencyKey());

  // A staff link's key arrives in the URL fragment once (never sent to any server), then lives on
  // this device. Without one, a signed-in member of the queue's business runs it with their session.
  useEffect(() => {
    const fromHash = new URLSearchParams(window.location.hash.slice(1)).get("key");
    if (fromHash) {
      staffKeys.set(code, fromHash);
      history.replaceState(null, "", window.location.pathname);
    }
    setDesk(selectedDesk.get(code));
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
  const connected = useQueueStream(data?.board.queueId, () => refresh(), {
    role: "staff",
    onViewers: (count) => setLiveViewers(count),
    onStats: (stats) => setLiveAvgSeconds(stats.averageServiceSeconds),
  });

  useEffect(() => {
    if (data !== undefined) {
      setLiveViewers(data.viewers);
    }
  }, [data]);

  async function run(key: string, action: () => Promise<unknown>) {
    setBusyAction(key);
    setActionError(undefined);
    try {
      await action();
      await refresh();
    } catch (e) {
      setActionError(e);
      await refresh();
    } finally {
      setBusyAction(null);
    }
  }

  const callNext = () =>
    run("call-next", async () => {
      await api.callNext(code, access!, callKey.current, desk || undefined);
      callKey.current = newIdempotencyKey();
    });

  const loading = access === undefined || (Boolean(access) && !data && !error);
  const board = data?.board;
  const current = board?.nowServing[0];
  const viewers = liveViewers ?? data?.viewers ?? 0;
  const avgSeconds = liveAvgSeconds ?? board?.averageServiceSeconds;
  const paceMinutes = avgSeconds ? Math.max(1, Math.round(avgSeconds / 60)) : null;
  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <Header
        right={
          board && (
            <span className="flex items-center gap-3 text-sm text-fg-muted">
              <span className="hidden items-center gap-1.5 tabular-nums sm:inline-flex">
                {t("viewers", { count: viewers })}
              </span>
              <span className="flex items-center gap-2">
                <span className={connected ? "live-dot text-accent" : "live-dot opacity-40"} aria-hidden />
                {t(`status${board.status}`)}
              </span>
            </span>
          )
        }
      />
      <main className="mx-auto grid w-full max-w-3xl gap-6 px-5 pb-20">
        <ErrorNote error={error} onRetry={refresh} />
        {loading && <ConsoleSkeleton label={tc("loading")} />}
        {error instanceof ApiError && error.code === "STAFF_KEY_INVALID" && !signedIn && (
          <Link href="/signin" className="btn btn-primary w-fit">
            {t("signIn")}{" "}
            <span className="arrow" aria-hidden>
              →
            </span>
          </Link>
        )}
        {board && data && (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-3xl font-semibold tracking-[-0.03em]">{board.name}</h1>
              <span className="flex items-baseline gap-4">
                {signedIn && (
                  <Link
                    href="/app"
                    className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg"
                  >
                    {t("places")}
                  </Link>
                )}
                <Link
                  href={`/poster/${board.code}`}
                  className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg"
                >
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-medium text-fg-muted">{t("nowServing")}</h2>
                <p className="text-sm text-fg-muted tabular-nums">
                  {t("servedToday", { count: board.servedToday })} · {t("viewers", { count: viewers })}
                  {paceMinutes !== null ? ` · ${t("pace", { minutes: paceMinutes })}` : ""}
                </p>
              </div>
              <div className="overflow-hidden">
                <p
                  key={current ? `${current.number}-${current.calledAt}` : "none"}
                  className="ticket-number roll-in text-[clamp(4rem,18vw,7rem)]"
                >
                  {current?.number ?? "···"}
                </p>
              </div>
              {current && (
                <div className="flex flex-wrap gap-2">
                  <button
                    className="btn btn-quiet"
                    disabled={busy}
                    aria-busy={busyAction === "serve"}
                    onClick={() => run("serve", () => api.ticketAction(code, access!, current.number, "serve"))}
                  >
                    {busyAction === "serve" && <Spinner />}
                    {t("served")}
                  </button>
                  <button
                    className="btn btn-quiet"
                    disabled={busy}
                    aria-busy={busyAction === "recall"}
                    onClick={() => run("recall", () => api.ticketAction(code, access!, current.number, "recall"))}
                  >
                    {busyAction === "recall" && <Spinner />}
                    {t("recall")}
                  </button>
                  <button
                    className="btn btn-quiet"
                    disabled={busy}
                    aria-busy={busyAction === "no-show"}
                    onClick={() => run("no-show", () => api.ticketAction(code, access!, current.number, "no-show"))}
                  >
                    {busyAction === "no-show" && <Spinner />}
                    {t("noShow")}
                  </button>
                </div>
              )}
              <button
                className="btn btn-primary min-h-20 text-2xl"
                disabled={busy || board.waiting.length === 0}
                aria-busy={busyAction === "call-next"}
                onClick={callNext}
              >
                {busyAction === "call-next" && <Spinner className="size-6" />}
                {board.waiting.length === 0
                  ? t("nobodyWaiting")
                  : busyAction === "call-next"
                    ? t("calling")
                    : `${t("callNext")} · ${board.waiting[0]}`}
              </button>
              <ErrorNote error={actionError} />

              <div className="grid gap-2.5">
                {data.desks.length > 0 && (
                  <div className="flex flex-wrap gap-2" role="group" aria-label={t("desk")}>
                    {data.desks.map((item) => {
                      const active = desk === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={active}
                          className={`min-h-10 rounded-full px-3.5 text-sm font-medium transition-colors ${
                            active
                              ? "bg-accent text-white"
                              : "bg-bg text-fg shadow-[inset_0_0_0_1px_var(--hairline)] hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
                          }`}
                          onClick={() => {
                            const next = active ? "" : item;
                            setDesk(next);
                            selectedDesk.set(code, next);
                          }}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                )}
                <label className="flex items-center gap-3 text-sm">
                  <span className="text-fg-muted">{t("desk")}</span>
                  <input
                    className="field min-h-10 max-w-48"
                    maxLength={20}
                    value={desk}
                    placeholder={data.desks.length > 0 ? t("deskCustom") : t("deskPlaceholder")}
                    onChange={(e) => {
                      setDesk(e.target.value);
                      selectedDesk.set(code, e.target.value);
                    }}
                  />
                </label>
              </div>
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
                      <span className="font-display text-3xl font-bold tabular-nums">{w.number}</span>
                      <span className="flex-1 truncate text-fg-muted">{w.firstName}</span>
                      <button
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
                        disabled={busy}
                        aria-busy={busyAction === `cancel-${w.number}`}
                        onClick={() =>
                          run(`cancel-${w.number}`, () => api.ticketAction(code, access!, w.number, "cancel"))
                        }
                      >
                        {busyAction === `cancel-${w.number}` && <Spinner className="size-3.5" />}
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
                run("walk-in", async () => {
                  const ticket = await api.walkIn(code, access!, newIdempotencyKey(), walkInName);
                  setWalkInName("");
                  setNotice(t("walkInAdded", { number: ticket.number }));
                });
              }}
            >
              <label className="grid flex-1 gap-2">
                <span className="font-medium">{t("walkIn")}</span>
                <input
                  className="field"
                  maxLength={30}
                  value={walkInName}
                  placeholder={t("walkInName")}
                  onChange={(e) => setWalkInName(e.target.value)}
                />
              </label>
              <button
                className="btn btn-quiet"
                disabled={busy || board.status !== "OPEN"}
                aria-busy={busyAction === "walk-in"}
              >
                {busyAction === "walk-in" && <Spinner className="size-3.5" />}
                {t("walkInAdd")}
              </button>
              {notice && (
                <p key={notice} role="status" className="row-in w-full text-sm text-fg-muted">
                  {notice}
                </p>
              )}
            </form>

            <details className="group rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                <span>
                  {t("recentTitle")}{" "}
                  <span className="font-normal text-fg-muted tabular-nums">· {data.recent.length}</span>
                </span>
                <span aria-hidden className="text-fg-muted transition-transform duration-200 group-open:rotate-180">
                  ↓
                </span>
              </summary>
              <div className="border-t border-hairline px-5 py-4">
                {data.recent.length === 0 ? (
                  <p className="text-sm text-fg-muted">{t("recentEmpty")}</p>
                ) : (
                  <ul className="divide-y divide-hairline">
                    {data.recent.map((r) => (
                      <li
                        key={`${r.number}-${r.issuedAt}`}
                        className="row-in flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="font-display text-2xl leading-none font-bold tabular-nums">{r.number}</span>
                          <span className="truncate text-fg">
                            {r.firstName ?? tc("queueCode")}
                            {r.desk && <span className="text-fg-muted"> · {r.desk}</span>}
                          </span>
                        </div>
                        <span className="flex items-center gap-2 text-xs text-fg-muted tabular-nums">
                          <span>{t(`ticketStatus${r.status}`)}</span>
                          <span aria-hidden>·</span>
                          <time>{formatTime(r.closedAt ?? r.calledAt ?? r.issuedAt)}</time>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>

            <div className="flex flex-wrap gap-3 border-t border-hairline pt-6">
              {board.status === "OPEN" ? (
                <button
                  className="btn btn-quiet"
                  disabled={busy}
                  aria-busy={busyAction === "pause"}
                  onClick={() => run("pause", () => api.queueStatus(code, access!, "pause"))}
                >
                  {busyAction === "pause" && <Spinner className="size-3.5" />}
                  {t("pause")}
                </button>
              ) : (
                <button
                  className="btn btn-quiet"
                  disabled={busy}
                  aria-busy={busyAction === "open"}
                  onClick={() => run("open", () => api.queueStatus(code, access!, "open"))}
                >
                  {busyAction === "open" && <Spinner className="size-3.5" />}
                  {t("resume")}
                </button>
              )}
              {board.status !== "CLOSED" && (
                <button
                  className="btn btn-quiet"
                  disabled={busy}
                  aria-busy={busyAction === "close"}
                  onClick={() => run("close", () => api.queueStatus(code, access!, "close"))}
                >
                  {busyAction === "close" && <Spinner className="size-3.5" />}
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
