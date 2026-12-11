"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { AddForm } from "@/components/places/AddForm";
import { LocationSettings } from "@/components/places/LocationSettings";
import { Onboarding } from "@/components/places/Onboarding";
import { QueueItem } from "@/components/places/QueueItem";
import { RecentActivity } from "@/components/places/RecentActivity";
import { DashboardSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import {
  type ActivityItem,
  auth,
  type Claimable,
  type Membership,
  type Organization,
  places,
  type QueueSummary,
  type Session,
} from "@/lib/api";
import { currentOrganization, staffKeys } from "@/lib/storage";

type Dashboard = {
  memberships: Membership[];
  organization?: Organization;
  queues: QueueSummary[];
  claimable: Claimable[];
  activity: ActivityItem[];
};

/** The owner's home: business overview, inline rename, locations, queues, desks, and recent activity. */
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

  const load = useCallback(async (preferred?: string) => {
    try {
      const current = await auth.session();
      setSession(current);
      if (!current.account) return;
      const memberships = await places.mine();
      const id = memberships.find((m) => m.id === (preferred ?? currentOrganization.get()))?.id ?? memberships[0]?.id;
      if (!id) {
        setData({ memberships, queues: [], claimable: [], activity: [] });
        return;
      }
      currentOrganization.set(id);
      const [organization, queues, activity] = await Promise.all([
        places.organization(id),
        places.queues(id),
        places.activity(id).catch(() => [] as ActivityItem[]),
      ]);
      const onDevice = staffKeys.all();
      const claimable =
        organization.role !== "STAFF" && onDevice.length ? await places.claimable(current.csrfToken, onDevice).catch(() => []) : [];
      setData({ memberships, organization, queues, claimable, activity });
      setOrgName(organization.name);
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const csrf = session?.csrfToken ?? "";
  const organization = data?.organization;
  const canManage = organization ? organization.role !== "STAFF" : false;
  const firstLocation = organization?.locations[0];
  const loading = !error && (!session || (Boolean(session.account) && !data));

  const totalWaiting = data?.queues.reduce((acc, q) => acc + q.waiting, 0) ?? 0;
  const totalServed = data?.queues.reduce((acc, q) => acc + q.servedToday, 0) ?? 0;
  const totalViewers = data?.queues.reduce((acc, q) => acc + q.viewers, 0) ?? 0;
  const openQueues = data?.queues.filter((q) => q.status === "OPEN").length ?? 0;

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
      <main className="mx-auto w-full max-w-3xl px-5 pb-24">
        <ErrorNote error={error} onRetry={() => load()} />

        {loading && <DashboardSkeleton label={tc("loading")} />}

        {session && !session.account && (
          <section className="stagger">
            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]" style={{ "--i": 0 } as React.CSSProperties}>
              {t("signInTitle")}
            </h1>
            <p className="mt-3 text-fg-muted" style={{ "--i": 1 } as React.CSSProperties}>
              {t("signInBody")}
            </p>
            <Link href="/signin" className="btn btn-primary mt-8" style={{ "--i": 2 } as React.CSSProperties}>
              {t("signIn")} <span className="arrow" aria-hidden>→</span>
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
                    <button className="btn btn-primary min-h-11" disabled={renameBusy || !orgName.trim() || orgName.trim() === organization.name} aria-busy={renameBusy}>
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
                    <h1 className="text-[clamp(2rem,8vw,2.25rem)] font-semibold leading-tight tracking-[-0.03em] [overflow-wrap:anywhere]">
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
              <dl className="mt-6 grid grid-cols-2 divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="p-4">
                  <dt className="text-xs font-medium text-fg-muted">{t("metricWaiting")}</dt>
                  <dd className="mt-1 font-display text-3xl font-bold leading-none tabular-nums">{totalWaiting}</dd>
                </div>
                <div className="p-4">
                  <dt className="text-xs font-medium text-fg-muted">{t("metricServed")}</dt>
                  <dd className="mt-1 font-display text-3xl font-bold leading-none tabular-nums">{totalServed}</dd>
                </div>
                <div className="p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
                    {totalViewers > 0 && <span className="live-dot text-accent" aria-hidden />}
                    {t("metricViewers")}
                  </dt>
                  <dd className="mt-1 font-display text-3xl font-bold leading-none tabular-nums">{totalViewers}</dd>
                </div>
                <div className="p-4">
                  <dt className="text-xs font-medium text-fg-muted">{t("metricActive")}</dt>
                  <dd className="mt-1 font-display text-3xl font-bold leading-none tabular-nums">
                    {openQueues}/{data.queues.length}
                  </dd>
                </div>
              </dl>
            )}

            {notice && (
              <p key={notice} role="status" className="row-in mt-6 rounded-md bg-surface p-4 text-sm shadow-[inset_0_0_0_1px_var(--hairline)]">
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

            {organization.locations.map((location) => {
              const queues = data.queues.filter((q) => q.locationId === location.id);
              return (
                <section key={location.id} className="mt-10">
                  <div className="mb-4">
                    {organization.locations.length > 1 && <h2 className="text-2xl font-semibold tracking-[-0.02em]">{location.name}</h2>}
                    {canManage && <LocationSettings location={location} csrfToken={csrf} onSaved={() => load(organization.id)} />}
                  </div>
                  {queues.length === 0 ? (
                    <p className="rounded-lg p-5 text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">{t("emptyQueues")}</p>
                  ) : (
                    <ul className="grid gap-4">
                      {queues.map((queue) => (
                        <QueueItem
                          key={`${queue.code}-${queue.name}`}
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
              <section className="mt-12 max-w-md border-t border-hairline pt-8">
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

            <RecentActivity items={data.activity} onRefresh={() => load(organization.id)} />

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
