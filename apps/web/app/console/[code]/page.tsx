"use client";

import NumberFlow from "@number-flow/react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { ApiError, api, newIdempotencyKey } from "@/lib/api";
import { staffKeys } from "@/lib/storage";
import { useLatest } from "@/lib/useLatest";
import { useQueueStream } from "@/lib/useQueueStream";

/** The staff console. "Call next" happens hundreds of times a day, so it is big, fast and plain. */
export default function ConsolePage() {
  const { code: rawCode } = useParams<{ code: string }>();
  const code = rawCode.toUpperCase();
  const t = useTranslations("console");
  const [staffKey, setStaffKey] = useState<string | null>(null);
  const [desk, setDesk] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  const [walkInName, setWalkInName] = useState("");
  const callKey = useRef(newIdempotencyKey());

  // The staff key arrives in the URL fragment once (never sent to any server), then lives on this device.
  useEffect(() => {
    const fromHash = new URLSearchParams(window.location.hash.slice(1)).get("key");
    if (fromHash) {
      staffKeys.set(code, fromHash);
      history.replaceState(null, "", window.location.pathname);
    }
    setStaffKey(fromHash ?? staffKeys.get(code));
    setDesk(localStorage.getItem("waitless:desk") ?? "");
  }, [code]);

  const load = useCallback(() => {
    if (!staffKey) return Promise.reject(new ApiError("STAFF_KEY_INVALID"));
    return api.console(code, staffKey);
  }, [code, staffKey]);
  const { data, error, refresh } = useLatest(load);
  useEffect(() => {
    if (staffKey !== null) refresh();
  }, [staffKey, refresh]);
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
      await api.callNext(code, staffKey!, callKey.current, desk || undefined);
      callKey.current = newIdempotencyKey();
    });

  if (staffKey === null && !error) return <Header />;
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
        {board && (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-3xl font-semibold tracking-[-0.03em]">{board.name}</h1>
              <span className="font-mono text-fg-muted">{board.code}</span>
            </div>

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
                  <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.ticketAction(code, staffKey!, current.number, "serve"))}>
                    {t("served")}
                  </button>
                  <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.ticketAction(code, staffKey!, current.number, "recall"))}>
                    {t("recall")}
                  </button>
                  <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.ticketAction(code, staffKey!, current.number, "no-show"))}>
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
                        onClick={() => run(() => api.ticketAction(code, staffKey!, w.number, "cancel"))}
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
                  const ticket = await api.walkIn(code, staffKey!, newIdempotencyKey(), walkInName);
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
                <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.queueStatus(code, staffKey!, "pause"))}>
                  {t("pause")}
                </button>
              ) : (
                <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.queueStatus(code, staffKey!, "open"))}>
                  {t("resume")}
                </button>
              )}
              {board.status !== "CLOSED" && (
                <button className="btn btn-quiet" disabled={busy} onClick={() => run(() => api.queueStatus(code, staffKey!, "close"))}>
                  {t("close")}
                </button>
              )}
            </div>
          </>
        )}
      </main>
    </>
  );
}
