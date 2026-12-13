"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { DeskPicker } from "@/components/console/DeskPicker";
import { RecentList } from "@/components/console/RecentList";
import { Screens } from "@/components/console/Screens";
import { actionKey, OtherDesks, Stage, type TicketAction } from "@/components/console/Stage";
import { WaitingList, WalkInForm } from "@/components/console/WaitingList";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { ConsoleSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { useConfirm } from "@/components/ui/Confirm";
import {
  ArrowLeftIcon,
  CopyIcon,
  DotsThreeIcon,
  PauseIcon,
  PlayIcon,
  QrCodeIcon,
  StopIcon,
  TelevisionSimpleIcon,
} from "@/components/ui/icons";
import { Menu, MenuItem, MenuLink, MenuSeparator } from "@/components/ui/Menu";
import { TabPanel, Tabs } from "@/components/ui/Tabs";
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
  const tp = useTranslations("places");
  const confirm = useConfirm();
  // undefined while deciding; null when there is neither a staff link nor a session.
  const [access, setAccess] = useState<StaffAuth | null>();
  const [signedIn, setSignedIn] = useState(false);
  const [desk, setDesk] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busy = busyAction !== null;
  const [actionError, setActionError] = useState<unknown>();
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

  /** Runs one action at a time and refreshes after it. Resolves to whether it worked. */
  async function run(key: string, action: () => Promise<unknown>) {
    setBusyAction(key);
    setActionError(undefined);
    try {
      await action();
      await refresh();
      return true;
    } catch (e) {
      setActionError(e);
      await refresh();
      return false;
    } finally {
      setBusyAction(null);
    }
  }

  const callNext = () =>
    run("call-next", async () => {
      await api.callNext(code, access!, callKey.current, desk || undefined);
      callKey.current = newIdempotencyKey();
    });

  const act = (number: string, action: TicketAction) =>
    run(actionKey(number, action), () => api.ticketAction(code, access!, number, action));

  async function remove(number: string) {
    const yes = await confirm({
      title: t("removeTitle", { number }),
      body: t("removeBody"),
      action: t("remove"),
      danger: true,
    });
    if (yes) await act(number, "cancel");
  }

  const setStatus = (status: "open" | "pause" | "close") => run("status", () => api.queueStatus(code, access!, status));

  async function closeForToday() {
    if (await confirm({ title: t("closeTitle"), body: t("closeBody"), action: t("close") })) await setStatus("close");
  }

  const loading = access === undefined || (Boolean(access) && !data && !error);
  const board = data?.board;
  const open = board?.status === "OPEN";
  // With a desk picked, this device follows its own customer; without one, the latest call.
  const mine = desk.trim().toLowerCase();
  const current = mine
    ? board?.nowServing.find((ticket) => (ticket.desk ?? "").toLowerCase() === mine)
    : board?.nowServing[0];
  const viewers = liveViewers ?? data?.viewers ?? 0;
  const avgSeconds = liveAvgSeconds ?? board?.averageServiceSeconds;
  const paceMinutes = avgSeconds ? Math.max(1, Math.round(avgSeconds / 60)) : null;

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
      <main className="mx-auto w-full max-w-5xl px-5 pb-20">
        <ErrorNote error={error} onRetry={refresh} />
        {loading && <ConsoleSkeleton label={tc("loading")} />}
        {error instanceof ApiError && error.code === "STAFF_KEY_INVALID" && !signedIn && (
          <Link href="/signin" className="btn btn-primary mt-4">
            {t("signIn")}{" "}
            <span className="arrow" aria-hidden>
              →
            </span>
          </Link>
        )}
        {board && data && (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="text-[clamp(1.75rem,6vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] [overflow-wrap:anywhere]">
                  {board.name}
                </h1>
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 font-mono text-fg-muted hover:text-fg"
                  aria-label={t("copyCode", { code: board.code })}
                  onClick={async () => {
                    await navigator.clipboard.writeText(board.code);
                    toast.success(t("codeCopied"));
                  }}
                >
                  {board.code}
                  <CopyIcon size={16} />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="btn btn-quiet min-h-11"
                  disabled={busy}
                  aria-busy={busyAction === "status"}
                  onClick={() => setStatus(open ? "pause" : "open")}
                >
                  {busyAction === "status" ? (
                    <Spinner className="size-4" />
                  ) : open ? (
                    <PauseIcon size={16} />
                  ) : (
                    <PlayIcon size={16} />
                  )}
                  {open ? t("pause") : t("resume")}
                </button>
                <Menu
                  trigger={
                    <button type="button" className="icon-btn" aria-label={t("more")}>
                      <DotsThreeIcon size={24} weight="bold" />
                    </button>
                  }
                >
                  {signedIn && (
                    <MenuLink icon={<ArrowLeftIcon size={20} />} href="/app">
                      {t("places")}
                    </MenuLink>
                  )}
                  <MenuLink icon={<QrCodeIcon size={20} />} href={`/poster/${board.code}`}>
                    {t("poster")}
                  </MenuLink>
                  <MenuLink icon={<TelevisionSimpleIcon size={20} />} href={`/display/${board.code}`}>
                    {tp("tv")}
                  </MenuLink>
                  {board.status !== "CLOSED" && (
                    <>
                      <MenuSeparator />
                      <MenuItem icon={<StopIcon size={20} />} onSelect={closeForToday}>
                        {t("close")}
                      </MenuItem>
                    </>
                  )}
                </Menu>
              </div>
            </div>

            {data.guest && (
              <section className="panel mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5">
                <div className="max-w-xl">
                  <h2 className="font-semibold">{t("guestTitle")}</h2>
                  <p className="mt-1 text-sm text-fg-muted">{t("guestBody")}</p>
                </div>
                <Link href="/app" className="btn btn-quiet min-h-11">
                  {t("guestAction")}
                </Link>
              </section>
            )}

            <div className="mt-5 grid grid-cols-1 items-start gap-x-7 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="grid min-w-0 grid-cols-1 gap-8">
                <Stage
                  current={current}
                  facts={[
                    t("servedToday", { count: board.servedToday }),
                    paceMinutes !== null && t("pace", { minutes: paceMinutes }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  busyAction={busyAction}
                  onAct={act}
                >
                  <button
                    type="button"
                    className="btn btn-primary min-h-20 w-full px-3 text-[clamp(1.25rem,6vw,1.5rem)]"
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
                  <DeskPicker
                    desks={data.desks}
                    value={desk}
                    onChange={(next) => {
                      setDesk(next);
                      selectedDesk.set(code, next);
                    }}
                  />
                </Stage>
                <OtherDesks
                  tickets={board.nowServing.filter((ticket) => ticket !== current)}
                  busyAction={busyAction}
                  onAct={act}
                />
              </div>

              <div className="panel min-w-0 p-4">
                <Tabs
                  label={t("tabs")}
                  defaultValue="waiting"
                  tabs={[
                    {
                      value: "waiting",
                      label: (
                        <>
                          {t("waitingList")}{" "}
                          <span key={data.waiting.length} className="roll-in inline-block tabular-nums">
                            {data.waiting.length}
                          </span>
                        </>
                      ),
                    },
                    { value: "recent", label: t("tabRecent") },
                    { value: "screens", label: t("tabScreens") },
                  ]}
                >
                  <TabPanel value="waiting" className="grid gap-4 pt-5">
                    <WalkInForm
                      disabled={busy || !open}
                      busy={busyAction === "walk-in"}
                      onAdd={(name) =>
                        run("walk-in", async () => {
                          const ticket = await api.walkIn(code, access!, newIdempotencyKey(), name);
                          toast.success(t("walkInAdded", { number: ticket.number }));
                        })
                      }
                    />
                    <WaitingList
                      people={data.waiting}
                      busyAction={busyAction}
                      onRemove={remove}
                      empty={<p className="border-t border-hairline py-8 text-center text-fg-muted">{t("empty")}</p>}
                    />
                  </TabPanel>
                  <TabPanel value="recent" className="pt-3">
                    <RecentList tickets={data.recent} />
                  </TabPanel>
                  <TabPanel value="screens" className="pt-4">
                    <Screens code={code} access={access!} />
                  </TabPanel>
                </Tabs>
              </div>
            </div>
          </>
        )}
      </main>
    </>
  );
}
