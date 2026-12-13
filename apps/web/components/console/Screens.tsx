"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { SkeletonArea } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { displays, type PairedDisplay, type StaffAuth } from "@/lib/api";

/** TVs that show this queue: pair one with the code on its screen, or unpair it. */
export function Screens({ code, access }: { code: string; access: StaffAuth }) {
  const t = useTranslations("console");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [list, setList] = useState<PairedDisplay[]>();
  const [pairingCode, setPairingCode] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busy = busyAction !== null;
  const [error, setError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  const [url, setUrl] = useState("");

  const load = useCallback(() => displays.list(code, access).then(setList, setError), [code, access]);
  useEffect(() => {
    load();
    setUrl(`${window.location.host}/waitless/display`);
  }, [load]);

  async function run(key: string, action: () => Promise<unknown>, done?: string) {
    setBusyAction(key);
    setError(undefined);
    setNotice("");
    try {
      await action();
      if (done) setNotice(done);
      await load();
    } catch (e) {
      setError(e);
    } finally {
      setBusyAction(null);
    }
  }

  const date = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const time = (iso: string) =>
    new Date(iso).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <details className="group rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
        <span>
          {t("tvTitle")}{" "}
          <span className="font-normal text-fg-muted">
            · {list === undefined && !error ? t("tvLoading") : t("tvCount", { count: list?.length ?? 0 })}
          </span>
        </span>
        <span aria-hidden className="text-fg-muted transition-transform duration-200 group-open:rotate-180">
          ↓
        </span>
      </summary>
      <div className="grid gap-4 border-t border-hairline px-5 py-4">
        <p className="text-sm text-fg-muted">
          {t.rich("tvHow", { url: () => <span className="font-mono [overflow-wrap:anywhere] text-fg">{url}</span> })}
        </p>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run("pair", () => displays.pair(code, access, pairingCode), t("tvPaired")).then(() => setPairingCode(""));
          }}
        >
          <label className="grid flex-1 gap-2">
            <span className="font-medium">{t("tvCode")}</span>
            <input
              className="field font-mono tracking-[0.3em] uppercase"
              required
              maxLength={8}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={pairingCode}
              placeholder="ABC123"
              onChange={(e) => setPairingCode(e.target.value)}
            />
          </label>
          <button className="btn btn-quiet" disabled={busy} aria-busy={busyAction === "pair"}>
            {busyAction === "pair" && <Spinner className="size-3.5" />}
            {t("tvPair")}
          </button>
        </form>
        <ErrorNote error={error} />
        {notice && (
          <p key={notice} role="status" className="row-in text-sm text-fg-muted">
            {notice}
          </p>
        )}
        {list === undefined && !error && (
          <SkeletonArea label={tc("loading")} className="py-2">
            <div className="flex items-center justify-between gap-3 py-2">
              <div className="grid gap-2">
                <div className="sk h-4 w-20" />
                <div className="sk h-3.5 w-44" />
              </div>
              <div className="sk h-4 w-16" />
            </div>
          </SkeletonArea>
        )}
        {list && list.length > 0 && (
          <ul className="divide-y divide-hairline">
            {list.map((display, i) => (
              <li key={display.id} className="row-in flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{t("tvName", { n: i + 1 })}</p>
                  <p className="text-sm text-fg-muted">
                    {t("tvSince", { date: date(display.pairedAt) })}
                    {display.lastSeenAt && <> · {t("tvSeen", { time: time(display.lastSeenAt) })}</>}
                  </p>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
                  disabled={busy}
                  aria-busy={busyAction === `unpair-${display.id}`}
                  onClick={() => {
                    if (window.confirm(t("tvUnpairConfirm")))
                      run(`unpair-${display.id}`, () => displays.unpair(code, access, display.id));
                  }}
                >
                  {busyAction === `unpair-${display.id}` && <Spinner className="size-3.5" />}
                  {t("tvUnpair")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
