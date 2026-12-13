"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { AddForm } from "@/components/places/AddForm";
import { LocationSettings } from "@/components/places/LocationSettings";
import { Onboarding } from "@/components/places/Onboarding";
import { QueueItem } from "@/components/places/QueueItem";
import { RecentActivity } from "@/components/places/RecentActivity";
import { StatBand } from "@/components/places/StatBand";
import { WeekChart } from "@/components/places/WeekChart";
import { PlacesSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import {
  auth,
  type Claimable,
  type DaySummary,
  type Membership,
  type Organization,
  places,
  type QueueSummary,
  type Session,
} from "@/lib/api";
import { currentOrganization, staffKeys } from "@/lib/storage";
import { useLiveRefresh } from "@/lib/useLiveRefresh";

type Dashboard = {
  memberships: Membership[];
  organization?: Organization;
  queues: QueueSummary[];
  claimable: Claimable[];
  days: DaySummary[];
};

/**
 * The owner's home: how the day is going, every queue with its desks, the last days and the people
 * just served. It refreshes itself while it is on screen.
 */
export default function PlacesPage() {
  const t = useTranslations("places");
  const tc = useTranslations("common");
  const [session, setSession] = useState<Session>();
  const [data, setData] = useState<Dashboard>();
  const [error, setError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [renameBusy, setRenameBusy] = useState(false);
  const [claimBusyCode, setClaimBusyCode] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  // The newest request wins, so a slow refresh never brings back what an edit just changed.
  const requests = useRef(0);

  const load = useCallback(async (preferred?: string) => {
    const request = ++requests.current;
    try {
      const current = await auth.session();
      setSession(current);
      if (!current.account) return;
      const memberships = await places.mine();
      const id = memberships.find((m) => m.id === (preferred ?? currentOrganization.get()))?.id ?? memberships[0]?.id;
      if (!id) {
        setData({ memberships, queues: [], claimable: [], days: [] });
        return;
      }
      currentOrganization.set(id);
      const [organization, queues, days] = await Promise.all([
        places.organization(id),
        places.queues(id),
        places.days(id).catch(() => [] as DaySummary[]),
      ]);
      const onDevice = staffKeys.all();
      const claimable =
        organization.role !== "STAFF" && onDevice.length
          ? await places.claimable(current.csrfToken, onDevice).catch(() => [])
          : [];
      if (request !== requests.current) return;
      setData({ memberships, organization, queues, claimable, days });
      setTick((n) => n + 1);
      setError(undefined);
    } catch (e) {
      if (request === requests.current) setError(e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const organizationId = data?.organization?.id;
  const refresh = useCallback(async () => {
    if (!organizationId) return;
    const request = ++requests.current;
    try {
      const [queues, days] = await Promise.all([places.queues(organizationId), places.days(organizationId)]);
      if (request !== requests.current) return;
      setData((current) => (current?.organization?.id === organizationId ? { ...current, queues, days } : current));
      setTick((n) => n + 1);
    } catch {
      // The numbers on screen stay; the next tick tries again.
    }
  }, [organizationId]);
  useLiveRefresh(() => void refresh(), Boolean(organizationId));

  const csrf = session?.csrfToken ?? "";
  const organization = data?.organization;
  const canManage = organization ? organization.role !== "STAFF" : false;
  const firstLocation = organization?.locations[0];
  const loading = !error && (!session || (Boolean(session.account) && !data));

  const totalWaiting = data?.queues.reduce((acc, q) => acc + q.waiting, 0) ?? 0;
  const totalServed = data?.queues.reduce((acc, q) => acc + q.servedToday, 0) ?? 0;
  const totalViewers = data?.queues.reduce((acc, q) => acc + q.viewers, 0) ?? 0;
  const waitToday = data?.days.at(-1)?.averageWaitSeconds ?? null;

  async function saveBusinessName(e: React.FormEvent) {
    e.preventDefault();
    if (!organization || !orgName.trim()) return;
    setRenameBusy(true);
    setError(undefined);
    try {
      await places.rename(csrf, organization.id, orgName.trim());
      setRenaming(false);
      setNotice(t("businessRenamed"));
      await load(organization.id);
    } catch (err) {
      setError(err);
    } finally {
      setRenameBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-5xl px-5 pb-24">
        <ErrorNote error={error} onRetry={() => load()} />

        {loading && <PlacesSkeleton label={tc("loading")} />}

        {session && !session.account && (
          <section className="stagger">
            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]" style={{ "--i": 0 } as React.CSSProperties}>
              {t("signInTitle")}
            </h1>
            <p className="mt-3 text-fg-muted" style={{ "--i": 1 } as React.CSSProperties}>
              {t("signInBody")}
            </p>
            <Link href="/signin" className="btn btn-primary mt-8" style={{ "--i": 2 } as React.CSSProperties}>
              {t("signIn")}{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
            </Link>
            <p className="mt-8 text-sm text-fg-muted">
              <Link href="/new" className="underline underline-offset-4 hover:text-fg">
                {t("tryWithout")}
              </Link>
            </p>
          </section>
        )}

        {session?.account && data && !organization && (
          <div className="max-w-md">
            <Onboarding csrfToken={csrf} onDone={(id) => load(id)} />
          </div>
        )}

        {organization && data && (
          <>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fg-muted">{t("title")}</p>
                {renaming ? (
                  <form onSubmit={saveBusinessName} className="mt-1 flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor="rename-org-input">
                      {t("businessName")}
                    </label>
                    <input
                      id="rename-org-input"
                      className="field min-h-11 max-w-sm text-xl font-semibold"
                      required
                      maxLength={60}
                      autoFocus
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setRenaming(false);
                          setOrgName(organization.name);
                        } else if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) {
                          e.preventDefault();
                        }
                      }}
                    />
                    <button
                      className="btn btn-primary min-h-11"
                      disabled={renameBusy || !orgName.trim() || orgName.trim() === organization.name}
                      aria-busy={renameBusy}
                    >
                      {renameBusy && <Spinner className="size-3.5" />}
                      {renameBusy ? t("saving") : t("save")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-quiet min-h-11"
                      disabled={renameBusy}
                      onClick={() => {
                        setRenaming(false);
                        setOrgName(organization.name);
                      }}
                    >
                      {t("cancel")}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h1 className="text-[clamp(2rem,8vw,2.25rem)] leading-tight font-semibold tracking-[-0.03em] [overflow-wrap:anywhere]">
                      {organization.name}
                    </h1>
                    {canManage && (
                      <button
                        type="button"
                        className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg"
                        onClick={() => {
                          setOrgName(organization.name);
                          setRenaming(true);
                        }}
                      >
                        {t("rename")}
                      </button>
                    )}
                  </div>
                )}
                <p className="mt-1 text-sm text-fg-muted">
                  {t("youAre", { role: organization.role })}{" "}
                  <Link href="/app/team" className="font-semibold text-accent underline underline-offset-4">
                    {t("team")}
                  </Link>
                </p>
              </div>
              {data.memberships.length > 1 && (
                <label className="grid gap-1 text-sm">
                  <span className="text-fg-muted">{t("business")}</span>
                  <select className="field min-h-11" value={organization.id} onChange={(e) => load(e.target.value)}>
                    {data.memberships.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {data.queues.length > 0 && (
              <StatBand
                className="mt-6"
                label={t("overview")}
                stats={[
                  { label: t("metricWaiting"), value: totalWaiting },
                  { label: t("metricServed"), value: totalServed },
                  {
                    label: t("metricWait"),
                    // Under a minute reads as "<1", never as a wait of zero.
                    value: waitToday === null ? null : Math.max(1, Math.round(waitToday / 60)),
                    prefix: waitToday !== null && waitToday < 30 ? "<" : undefined,
                    suffix: " min",
                    empty: t("noDataYet"),
                  },
                  { label: t("metricViewers"), value: totalViewers, live: totalViewers > 0 },
                ]}
              />
            )}

            {notice && (
              <p
                key={notice}
                role="status"
                className="row-in mt-6 rounded-md bg-surface p-4 text-sm shadow-[inset_0_0_0_1px_var(--hairline)]"
              >
                {notice}
              </p>
            )}

            {firstLocation && data.claimable.length > 0 && (
              <section className="mt-8 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
                <h2 className="text-lg font-semibold">{t("claimTitle")}</h2>
                <p className="mt-1 text-sm text-fg-muted">{t("claimBody")}</p>
                <ul className="mt-4 grid gap-3">
                  {data.claimable.map((queue) => (
                    <li key={queue.code} className="flex flex-wrap items-center justify-between gap-3">
                      <span>
                        <span className="font-semibold">{queue.name}</span>{" "}
                        <span className="font-mono text-sm text-fg-muted">{queue.code}</span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-quiet min-h-11"
                        disabled={claimBusyCode === queue.code}
                        aria-busy={claimBusyCode === queue.code}
                        onClick={async () => {
                          const key = staffKeys.get(queue.code) ?? "";
                          setClaimBusyCode(queue.code);
                          try {
                            await places.claim(csrf, queue.code, key, firstLocation.id);
                            setNotice(t("claimed", { name: queue.name, location: firstLocation.name }));
                            await load(organization.id);
                          } catch (e) {
                            setError(e);
                          } finally {
                            setClaimBusyCode(null);
                          }
                        }}
                      >
                        {claimBusyCode === queue.code && <Spinner className="size-3.5" />}
                        {t("claim", { location: firstLocation.name })}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
              <div className="grid min-w-0 grid-cols-1 content-start gap-10">
                {organization.locations.map((location) => {
                  const queues = data.queues.filter((q) => q.locationId === location.id);
                  return (
                    <section key={location.id} aria-labelledby={`location-${location.id}`}>
                      <div className="mb-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-3">
                          <h2
                            id={`location-${location.id}`}
                            className="text-2xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]"
                          >
                            {organization.locations.length > 1 ? location.name : t("queuesTitle")}
                          </h2>
                          {queues.length > 0 && (
                            <p className="text-sm text-fg-muted tabular-nums">
                              {t("queuesOpen", {
                                open: queues.filter((q) => q.status === "OPEN").length,
                                total: queues.length,
                              })}
                            </p>
                          )}
                        </div>
                        {canManage && (
                          <LocationSettings
                            location={location}
                            csrfToken={csrf}
                            onSaved={() => load(organization.id)}
                          />
                        )}
                      </div>
                      {queues.length === 0 ? (
                        <p className="rounded-lg p-5 text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
                          {t("emptyQueues")}
                        </p>
                      ) : (
                        <ul className="grid gap-4">
                          {queues.map((queue) => (
                            <QueueItem
                              key={queue.code}
                              queue={queue}
                              canManage={canManage}
                              csrfToken={csrf}
                              onChanged={() => load(organization.id)}
                            />
                          ))}
                        </ul>
                      )}
                      {canManage && (
                        <div className="mt-5 max-w-md">
                          <AddForm
                            label={t("addQueue")}
                            placeholder={t("addQueuePlaceholder")}
                            onAdd={async (name) => {
                              await places.createQueue(csrf, location.id, name);
                              await load(organization.id);
                            }}
                          />
                        </div>
                      )}
                    </section>
                  );
                })}

                {canManage && (
                  <section className="max-w-md border-t border-hairline pt-8">
                    <AddForm
                      label={t("addLocation")}
                      placeholder={t("locationPlaceholder")}
                      hint={t("addLocationHint")}
                      onAdd={async (name) => {
                        await places.addLocation(csrf, organization.id, {
                          name,
                          timeZone: firstLocation?.timeZone,
                          language: firstLocation?.language,
                        });
                        await load(organization.id);
                      }}
                    />
                  </section>
                )}
              </div>
              <aside className="grid min-w-0 grid-cols-1 content-start gap-5" aria-label={t("overview")}>
                {data.days.length > 0 && <WeekChart days={data.days} />}
                <RecentActivity
                  key={organization.id}
                  organizationId={organization.id}
                  queues={data.queues}
                  tick={tick}
                />
              </aside>
            </div>

            <p className="mt-12 text-sm">
              <Link href="/account" className="text-fg-muted underline underline-offset-4 hover:text-fg">
                {t("account")}
              </Link>
            </p>
          </>
        )}
      </main>
    </>
  );
}
