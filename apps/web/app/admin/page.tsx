"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { AdminAccountsTab } from "@/components/admin/AdminAccountsTab";
import { AdminAuditTab } from "@/components/admin/AdminAuditTab";
import { AdminOrgsTab } from "@/components/admin/AdminOrgsTab";
import { AdminQueuesTab } from "@/components/admin/AdminQueuesTab";
import { DemoControlCard } from "@/components/admin/DemoControlCard";
import { QUEUE_STATUS_STYLE, toQueueStatus } from "@/components/admin/queueStatus";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { DashboardSkeleton } from "@/components/Skeleton";
import { TabPanel, Tabs } from "@/components/ui/Tabs";
import { admin, type AdminOverview, ApiError } from "@/lib/api";
import { useSession } from "@/lib/useSession";

type MainTab = "overview" | "queues" | "orgs" | "accounts" | "audit";
type ChartTab = "traffic" | "tickets" | "growth";

const TABS = [
  ["overview", "tabOverview"],
  ["queues", "tabQueues"],
  ["orgs", "tabOrgs"],
  ["accounts", "tabAccounts"],
  ["audit", "tabAudit"],
] as const;

export default function AdminPage() {
  const t = useTranslations("admin");
  const tp = useTranslations("places");
  const tc = useTranslations("common");
  const locale = useLocale();
  const { session, loading: sessionLoading } = useSession();

  const [mainTab, setMainTab] = useState<MainTab>("overview");
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [includeDemo, setIncludeDemo] = useState(false);
  const [chartTab, setChartTab] = useState<ChartTab>("traffic");
  const [overview, setOverview] = useState<AdminOverview>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>();

  const load = useCallback(
    async (selectedDays = days, withDemo = includeDemo) => {
      setLoading(true);
      setError(undefined);
      try {
        const data = await admin.overview(selectedDays, withDemo);
        setOverview(data);
      } catch (e) {
        setError(e);
      } finally {
        setLoading(false);
      }
    },
    [days, includeDemo],
  );

  useEffect(() => {
    if (session?.account?.admin) {
      void load(days, includeDemo);
    }
  }, [session?.account?.admin, days, includeDemo, load]);

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "2-digit", month: "short" });

  const formatShortDay = (ymd: string) => {
    const [, m, d] = ymd.split("-");
    return `${d}/${m}`;
  };

  if (sessionLoading || (session?.account?.admin && loading && !overview && !error)) {
    return (
      <>
        <Header />
        <main className="mx-auto w-full max-w-5xl px-5 pb-24">
          <DashboardSkeleton label={tc("loading")} />
        </main>
      </>
    );
  }

  if (!session?.account) {
    return (
      <>
        <Header />
        <main className="mx-auto w-full max-w-md px-5 pt-10 pb-24">
          <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">{t("badge")}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">{t("signInTitle")}</h1>
          <p className="mt-3 text-fg-muted">{t("signInBody")}</p>
          <Link href="/signin" className="btn btn-primary mt-6">
            {t("signInCta")} →
          </Link>
        </main>
      </>
    );
  }

  const forbidden =
    !session.account.admin ||
    (error instanceof ApiError && (error.code === "ROLE_FORBIDDEN" || error.code === "NOT_SIGNED_IN"));

  if (forbidden) {
    return (
      <>
        <Header />
        <main className="mx-auto w-full max-w-md px-5 pt-10 pb-24">
          <p className="font-mono text-xs tracking-[0.16em] text-danger uppercase">{t("restrictedBadge")}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">{t("restrictedTitle")}</h1>
          <p className="mt-3 text-fg-muted">{t("restrictedBody")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/app" className="btn btn-primary">
              {t("backToPlaces")} →
            </Link>
            <Link href="/" className="btn btn-quiet">
              {t("backHome")}
            </Link>
          </div>
        </main>
      </>
    );
  }

  const csrf = session.csrfToken;
  const totals = overview?.totals;
  const daily = overview?.daily ?? [];
  const topPaths = overview?.topPaths ?? [];
  const recentOrgs = overview?.recentOrganizations ?? [];
  const recentQueues = overview?.recentQueues ?? [];

  const maxChartValue = Math.max(
    1,
    ...daily.map((d) => {
      if (chartTab === "traffic") return Math.max(d.pageViews, d.uniqueVisitors);
      if (chartTab === "tickets") return Math.max(d.ticketsIssued, d.ticketsServed);
      return Math.max(d.newAccounts, d.newOrganizations, d.newQueues);
    }),
  );

  const maxPathViews = Math.max(1, ...topPaths.map((p) => p.views));

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-5xl px-5 pb-24">
        <div className="stagger pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--color-cobalt)] px-3 py-1 font-mono text-xs font-semibold text-white">
                {t("badge")}
              </span>
              <span className="font-mono text-xs text-fg-muted">{session.account.email}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {mainTab === "overview" && (
                <>
                  <button
                    type="button"
                    aria-pressed={includeDemo}
                    onClick={() => setIncludeDemo((v) => !v)}
                    className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                      includeDemo
                        ? "bg-accent text-on-accent"
                        : "bg-surface text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)] hover:text-fg"
                    }`}
                  >
                    {includeDemo ? t("demoIncluded") : t("demoExcluded")}
                  </button>
                  <div
                    className="flex rounded-full bg-surface p-1 shadow-[inset_0_0_0_1px_var(--hairline)]"
                    role="group"
                    aria-label={t("periodLabel")}
                  >
                    {([7, 14, 30] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={days === option}
                        onClick={() => setDays(option)}
                        className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
                          days === option ? "bg-fg text-bg" : "text-fg-muted hover:text-fg"
                        }`}
                      >
                        {t("daysOption", { days: option })}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <Link href="/app" className="btn btn-quiet min-h-9 px-3.5 text-xs">
                {t("backToPlaces")}
              </Link>
            </div>
          </div>

          <h1 className="mt-4 text-[clamp(2rem,7vw,3rem)] leading-[1.05] font-semibold tracking-[-0.035em]">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-[64ch] text-fg-muted">{t("lead")}</p>
        </div>

        <Tabs
          label={t("navLabel")}
          value={mainTab}
          tabs={TABS.map(([value, key]) => ({ value, label: t(key) }))}
          listClassName="mt-6 w-full min-w-max"
          onChange={(next) => {
            setMainTab(next);
            if (next !== "orgs") setSelectedOrgId(null);
            setError(undefined);
          }}
        >
          <TabPanel value={mainTab} className="mt-6">
            <ErrorNote error={error} onRetry={() => load(days, includeDemo)} />

            {mainTab === "overview" && totals && overview && (
              <>
                <DemoControlCard
                  demo={overview.demo}
                  csrf={csrf}
                  onUpdated={() => load(days, includeDemo)}
                  onError={setError}
                />

                <section
                  aria-label={t("kpiSection")}
                  className="mt-6 grid gap-px overflow-hidden rounded-lg bg-hairline shadow-[0_0_0_1px_var(--hairline)] sm:grid-cols-2 lg:grid-cols-3"
                >
                  <div className="bg-surface p-5">
                    <p className="text-sm font-medium text-fg-muted">{t("kpiUniqueVisitors")}</p>
                    <p className="mt-2 font-display text-4xl leading-none font-bold tabular-nums">
                      {totals.uniqueVisitors}
                    </p>
                    <p className="mt-1 text-xs text-fg-muted tabular-nums">
                      {t("last7Days", { count: totals.uniqueVisitorsLast7Days })}
                    </p>
                  </div>
                  <div className="bg-surface p-5">
                    <p className="text-sm font-medium text-fg-muted">{t("kpiPageViews")}</p>
                    <p className="mt-2 font-display text-4xl leading-none font-bold tabular-nums">
                      {totals.totalPageViews}
                    </p>
                    <p className="mt-1 text-xs text-fg-muted tabular-nums">
                      {t("last7Days", { count: totals.pageViewsLast7Days })}
                    </p>
                  </div>
                  <div className="bg-surface p-5">
                    <p className="text-sm font-medium text-fg-muted">{t("kpiAccounts")}</p>
                    <p className="mt-2 font-display text-4xl leading-none font-bold tabular-nums">
                      {totals.totalAccounts}
                    </p>
                    <p className="mt-1 text-xs text-fg-muted tabular-nums">
                      {t("newLast7Days", { count: totals.accountsLast7Days })}
                    </p>
                  </div>
                  <div className="bg-surface p-5">
                    <p className="text-sm font-medium text-fg-muted">{t("kpiBusinesses")}</p>
                    <p className="mt-2 font-display text-4xl leading-none font-bold tabular-nums">
                      {totals.realOrganizations}
                    </p>
                    <p className="mt-1 text-xs text-fg-muted tabular-nums">
                      {t("orgTotalNote", { total: totals.totalOrganizations })}
                    </p>
                  </div>
                  <div className="bg-surface p-5">
                    <p className="text-sm font-medium text-fg-muted">{t("kpiQueues")}</p>
                    <p className="mt-2 font-display text-4xl leading-none font-bold tabular-nums">
                      {totals.activeQueues}
                      <span className="text-base font-medium text-fg-muted"> / {totals.totalQueues}</span>
                    </p>
                    <p className="mt-1 text-xs text-fg-muted tabular-nums">
                      {t("openNow", { count: totals.openQueues })}
                    </p>
                  </div>
                  <div className="bg-surface p-5">
                    <p className="text-sm font-medium text-fg-muted">{t("kpiTickets")}</p>
                    <p className="mt-2 font-display text-4xl leading-none font-bold tabular-nums">
                      {totals.totalTickets}
                    </p>
                    <p className="mt-1 text-xs text-fg-muted tabular-nums">
                      {t("ticketsBreakdown", { today: totals.ticketsToday, served: totals.servedTickets })}
                    </p>
                  </div>
                </section>

                <section className="mt-4 grid grid-cols-3 divide-x divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
                  <div className="p-4">
                    <p className="text-xs text-fg-muted">{t("infraLocations")}</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">{totals.totalLocations}</p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-fg-muted">{t("infraPush")}</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">{totals.activePushSubscriptions}</p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-fg-muted">{t("infraDisplays")}</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">{totals.pairedDisplays}</p>
                  </div>
                </section>

                <section className="panel mt-8 p-5" aria-labelledby="daily-chart-title">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 id="daily-chart-title" className="text-lg font-semibold tracking-[-0.02em]">
                        {t("chartTitle", { days })}
                      </h2>
                      <p className="text-xs text-fg-muted">{t("chartSubtitle")}</p>
                    </div>
                    <div className="flex gap-1 rounded-full bg-bg p-1 shadow-[inset_0_0_0_1px_var(--hairline)]">
                      {(["traffic", "tickets", "growth"] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={chartTab === option}
                          onClick={() => setChartTab(option)}
                          className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
                            chartTab === option ? "bg-fg text-bg" : "text-fg-muted hover:text-fg"
                          }`}
                        >
                          {t(`tab_${option}`)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex h-44 items-end gap-1.5 overflow-x-auto pb-1">
                    {daily.map((point) => {
                      const primary =
                        chartTab === "traffic"
                          ? point.pageViews
                          : chartTab === "tickets"
                            ? point.ticketsIssued
                            : point.newAccounts;
                      const secondary =
                        chartTab === "traffic"
                          ? point.uniqueVisitors
                          : chartTab === "tickets"
                            ? point.ticketsServed
                            : point.newQueues;
                      const h1 = Math.max(primary > 0 ? 6 : 2, Math.round((primary / maxChartValue) * 128));
                      const h2 = Math.max(secondary > 0 ? 6 : 2, Math.round((secondary / maxChartValue) * 128));
                      const label = `${point.date}: ${primary} / ${secondary}`;

                      return (
                        <div
                          key={point.date}
                          className="flex min-w-[2.1rem] flex-1 flex-col items-center gap-1.5"
                          title={label}
                        >
                          <div className="flex h-32 w-full items-end justify-center gap-0.5">
                            <div className="w-2.5 rounded-t bg-accent/85" style={{ height: `${h1}px` }} />
                            <div className="w-2.5 rounded-t bg-fg/30" style={{ height: `${h2}px` }} />
                          </div>
                          <span className="font-mono text-[10px] text-fg-muted tabular-nums">
                            {formatShortDay(point.date)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-fg-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-sm bg-accent/85" aria-hidden />
                      {t(`legendPrimary_${chartTab}`)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-sm bg-fg/30" aria-hidden />
                      {t(`legendSecondary_${chartTab}`)}
                    </span>
                  </div>
                </section>

                <div className="mt-8 grid gap-6 lg:grid-cols-2">
                  <section className="panel p-5" aria-labelledby="top-paths-title">
                    <h2 id="top-paths-title" className="text-lg font-semibold tracking-[-0.02em]">
                      {t("topPathsTitle", { days })}
                    </h2>
                    {topPaths.length === 0 ? (
                      <p className="mt-3 text-sm text-fg-muted">{t("empty")}</p>
                    ) : (
                      <ul className="mt-4 grid gap-3">
                        {topPaths.map((item) => {
                          const pct = Math.max(4, Math.round((item.views / maxPathViews) * 100));
                          return (
                            <li key={item.path} className="grid gap-1 text-sm">
                              <div className="flex items-center justify-between gap-3">
                                <span className="truncate font-mono text-xs font-medium">{item.path}</span>
                                <span className="shrink-0 text-xs text-fg-muted tabular-nums">
                                  {t("pathStats", { views: item.views, visitors: item.uniqueVisitors })}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg">
                                <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>

                  <section className="panel p-5" aria-labelledby="recent-orgs-title">
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 id="recent-orgs-title" className="text-lg font-semibold tracking-[-0.02em]">
                        {t("recentOrgsTitle")}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrgId(null);
                          setMainTab("orgs");
                        }}
                        className="text-xs font-semibold text-accent underline underline-offset-4"
                      >
                        {t("manageAllOrgs")} →
                      </button>
                    </div>
                    {recentOrgs.length === 0 ? (
                      <p className="mt-3 text-sm text-fg-muted">{t("empty")}</p>
                    ) : (
                      <ul className="mt-4 divide-y divide-hairline">
                        {recentOrgs.map((org) => (
                          <li
                            key={org.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium">{org.name}</p>
                              <p className="text-xs text-fg-muted tabular-nums">
                                {t("orgStats", {
                                  members: org.members,
                                  locations: org.locations,
                                  queues: org.queues,
                                  tickets: org.ticketsTotal,
                                })}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <time className="font-mono text-xs text-fg-muted tabular-nums">
                                {formatDate(org.createdAt)}
                              </time>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrgId(org.id);
                                  setMainTab("orgs");
                                }}
                                className="btn btn-quiet min-h-8 px-2.5 text-xs"
                              >
                                {t("actionManage")}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                <section className="panel mt-6 p-5" aria-labelledby="recent-queues-title">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 id="recent-queues-title" className="text-lg font-semibold tracking-[-0.02em]">
                      {t("recentQueuesTitle")}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setMainTab("queues")}
                      className="text-xs font-semibold text-accent underline underline-offset-4"
                    >
                      {t("manageAllQueues")} →
                    </button>
                  </div>
                  {recentQueues.length === 0 ? (
                    <p className="mt-3 text-sm text-fg-muted">{t("empty")}</p>
                  ) : (
                    <ul className="mt-4 divide-y divide-hairline">
                      {recentQueues.map((q) => {
                        const queueStatus = toQueueStatus(q.status);
                        return (
                          <li
                            key={q.code}
                            className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold">{q.name}</span>
                                <span className="rounded bg-bg px-2 py-0.5 font-mono text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
                                  {q.code}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${QUEUE_STATUS_STYLE[queueStatus]}`}
                                >
                                  {tp(`status${queueStatus}`)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-fg-muted tabular-nums">
                                {q.organizationName} ·{" "}
                                {t("queueStats", { waiting: q.waiting, served: q.servedTotal, total: q.ticketsTotal })}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Link href={`/console/${q.code}`} className="btn btn-quiet min-h-9 px-3 text-xs">
                                {t("openConsole")}
                              </Link>
                              <Link href={`/join/${q.code}`} className="btn btn-quiet min-h-9 px-3 text-xs">
                                {t("openJoin")}
                              </Link>
                              <Link href={`/display/${q.code}`} className="btn btn-quiet min-h-9 px-3 text-xs">
                                {t("openDisplay")}
                              </Link>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </>
            )}

            {mainTab === "queues" && <AdminQueuesTab csrf={csrf} onError={setError} />}

            {mainTab === "orgs" && (
              <AdminOrgsTab
                csrf={csrf}
                initialSelectedId={selectedOrgId}
                onClearSelected={() => setSelectedOrgId(null)}
                onChanged={() => void load(days, includeDemo)}
                onError={setError}
              />
            )}

            {mainTab === "accounts" && (
              <AdminAccountsTab csrf={csrf} selfEmail={session.account.email} onError={setError} />
            )}

            {mainTab === "audit" && <AdminAuditTab onError={setError} />}
          </TabPanel>
        </Tabs>
      </main>
    </>
  );
}
