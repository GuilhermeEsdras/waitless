"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ErrorNote } from "@/components/ErrorNote";
import { SkeletonArea } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { useConfirm } from "@/components/ui/Confirm";
import { XIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/Tooltip";
import { displays, type PairedDisplay, type StaffAuth } from "@/lib/api";

/** TVs that show this queue: pair one with the code on its screen, or unpair it. */
export function Screens({ code, access }: { code: string; access: StaffAuth }) {
  const t = useTranslations("console");
  const tc = useTranslations("common");
  const locale = useLocale();
  const confirm = useConfirm();
  const [list, setList] = useState<PairedDisplay[]>();
  const [pairingCode, setPairingCode] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busy = busyAction !== null;
  const [error, setError] = useState<unknown>();
  const [url, setUrl] = useState("");

  const load = useCallback(() => displays.list(code, access).then(setList, setError), [code, access]);
  useEffect(() => {
    load();
    setUrl(`${window.location.host}/waitless/display`);
  }, [load]);

  async function run(key: string, action: () => Promise<unknown>, done?: string) {
    setBusyAction(key);
    setError(undefined);
    try {
      await action();
      if (done) toast.success(done);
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
    <div className="grid gap-4 pt-1">
      <p className="text-sm text-fg-muted">
        {t.rich("tvHow", { url: () => <span className="font-mono [overflow-wrap:anywhere] text-fg">{url}</span> })}
      </p>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run("pair", () => displays.pair(code, access, pairingCode), t("tvPaired")).then(() => setPairingCode(""));
        }}
      >
        <label className="grid min-w-0 flex-1 gap-1.5">
          <span className="text-sm font-medium">{t("tvCode")}</span>
          <input
            className="field min-h-12 font-mono tracking-[0.3em] uppercase"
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
        <ul className="divide-y divide-hairline border-t border-hairline">
          {list.map((display, i) => (
            <li key={display.id} className="row-in flex items-center justify-between gap-3 py-2">
              <div>
                <p className="font-medium">{t("tvName", { n: i + 1 })}</p>
                <p className="text-sm text-fg-muted">
                  {t("tvSince", { date: date(display.pairedAt) })}
                  {display.lastSeenAt && <> · {t("tvSeen", { time: time(display.lastSeenAt) })}</>}
                </p>
              </div>
              <Tooltip label={t("tvUnpair")}>
                <button
                  type="button"
                  className="icon-btn"
                  data-danger
                  disabled={busy}
                  aria-busy={busyAction === `unpair-${display.id}`}
                  aria-label={`${t("tvUnpair")}: ${t("tvName", { n: i + 1 })}`}
                  onClick={async () => {
                    const yes = await confirm({
                      title: t("tvUnpairTitle"),
                      body: t("tvUnpairBody"),
                      action: t("tvUnpair"),
                      danger: true,
                    });
                    if (yes) await run(`unpair-${display.id}`, () => displays.unpair(code, access, display.id));
                  }}
                >
                  {busyAction === `unpair-${display.id}` ? <Spinner className="size-4" /> : <XIcon size={20} />}
                </button>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
