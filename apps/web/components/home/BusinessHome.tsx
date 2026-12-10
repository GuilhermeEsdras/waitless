"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Header } from "@/components/Header";
import {
  type ActivityItem,
  type Membership,
  type Organization,
  type QueueStatus,
  type QueueSummary,
} from "@/lib/api";
import { type ActiveTicket } from "@/lib/useActiveTickets";

const QUEUE_STATUS_STYLE: Record<QueueStatus, string> = {
  OPEN: "bg-accent/10 text-accent",
  PAUSED: "bg-hairline text-fg",
  CLOSED: "bg-hairline text-fg-muted",
};

const ACTIVITY_STATUS_STYLE: Record<ActivityItem["status"], string> = {
  SERVED: "bg-accent/10 text-accent",
  NO_SHOW: "bg-danger/10 text-danger",
  CANCELLED: "bg-hairline text-fg-muted",
  WAITING: "bg-hairline text-fg-muted",
  CALLED: "bg-accent/10 text-accent",
};

export function BusinessHome({
  email,
  isAdmin = false,
  memberships,
  organization,
  queues,
  activity,
  activeTickets,
  onSwitchOrg,
  switching,
}: {
  email: string;
  isAdmin?: boolean;
  memberships: Membership[];
  organization: Organization;
  queues: QueueSummary[];
  activity: ActivityItem[];
  activeTickets: ActiveTicket[];
  onSwitchOrg: (orgId: string) => void;
  switching?: boolean;
}) {
  const th = useTranslations("homeHub");
  const tp = useTranslations("places");
  const ta = useTranslations("activeTicket");
  const tc = useTranslations("common");
  const tt = useTranslations("ticket");
  const tcon = useTranslations("console");
  const locale = useLocale();

  const openQueues = queues.filter((q) => q.status === "OPEN").length;
  const totalWaiting = queues.reduce((sum, q) => sum + q.waiting, 0);
  const totalServed = queues.reduce((sum, q) => sum + q.servedToday, 0);
  const totalViewers = queues.reduce((sum, q) => sum + q.viewers, 0);
  const recentItems = activity.slice(0, 5);

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-5 pb-24">
        <div className="stagger pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-medium text-fg shadow-[inset_0_0_0_1px_var(--hairline)]">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
              <span>{th("signedInAs", { email })}</span>
            </span>
            <span className="rounded-full bg-bg px-3 py-1 font-mono text-xs font-medium text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
              {tp(`role${organization.role}`)}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-fg-muted">{th("businessEyebrow")}</p>
              <h1 className="mt-1 text-4xl font-semibold tracking-[-0.03em]">{organization.name}</h1>
              <p className="mt-1.5 text-sm text-fg-muted">{th("businessLead")}</p>
            </div>
            {memberships.length > 1 && (
              <label className="grid gap-1 text-xs text-fg-muted">
                <span>{th("switchBusiness")}</span>
                <select
                  className="field min-h-10 text-sm"
                  value={organization.id}
                  disabled={switching}
                  onChange={(e) => onSwitchOrg(e.target.value)}
                >
                  {memberships.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/app" className="btn btn-primary min-h-11 px-4 text-sm">
              {th("managePlaces")} <span className="arrow" aria-hidden>→</span>
            </Link>
            <Link href="/app/team" className="btn btn-quiet min-h-11 px-4 text-sm">
              {th("manageTeam")}
            </Link>
            <Link href="/display" className="btn btn-quiet min-h-11 px-4 text-sm">
              {th("pairTv")}
            </Link>
            <Link href="/account" className="btn btn-quiet min-h-11 px-4 text-sm">
              {th("account")}
            </Link>
            {isAdmin && (
              <Link href="/admin" className="btn btn-quiet min-h-11 px-4 text-sm font-semibold text-accent">
                {th("menuAdmin")} →
              </Link>
            )}
          </div>
        </div>

        {activeTickets.length > 0 && (
          <section role="region" aria-label={ta("region")} className="mt-7 grid gap-2.5">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-fg-muted">{th("activeTicketsTitle")}</p>
            {activeTickets.map((ticket) => {
              const called = ticket.status === "CALLED";
              return (
                <Link
                  key={ticket.token}
                  href={`/t/${ticket.token}`}
                  className={
                    called
                      ? "flex items-center justify-between gap-4 rounded-lg bg-[var(--color-cobalt)] p-3.5 text-white shadow-[var(--shadow-lift)]"
                      : "flex items-center justify-between gap-4 rounded-lg bg-surface p-3.5 text-fg shadow-[inset_0_0_0_1px_var(--hairline)] hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
                  }
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-display text-3xl font-extrabold leading-none tabular-nums">{ticket.number}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{ticket.queueName}</p>
                      <p className={`text-xs ${called ? "text-white/90" : "text-fg-muted"}`}>
                        {called
                          ? ticket.desk
                            ? tt("calledBody", { desk: ticket.desk })
                            : tt("calledBodyNoDesk")
                          : ticket.offline
                            ? ta("offline")
                            : tc("ahead", { count: ticket.ahead })}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold">
                    {called ? ta("openCalled") : ta("open")} →
                  </span>
                </Link>
              );
            })}
          </section>
        )}

        <section
          aria-label={th("businessEyebrow")}
          className="mt-8 grid grid-cols-2 divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)] sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          <div className="p-4">
            <p className="text-xs font-medium text-fg-muted">{th("metricOpenQueues")}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {openQueues}
              <span className="text-sm font-normal text-fg-muted"> / {queues.length}</span>
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium text-fg-muted">{th("metricWaiting")}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{totalWaiting}</p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium text-fg-muted">{th("metricServed")}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{totalServed}</p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium text-fg-muted">{th("metricWatching")}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{totalViewers}</p>
          </div>
        </section>

        <section className="mt-10" aria-labelledby="home-queues-title">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="home-queues-title" className="text-xl font-semibold tracking-[-0.02em]">
              {th("queuesTitle")}
            </h2>
            <Link href="/app" className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg">
              {th("viewAllPlaces")}
            </Link>
          </div>

          {queues.length === 0 ? (
            <div className="mt-4 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
              <p className="text-fg-muted">{th("queuesEmpty")}</p>
              <Link href="/app" className="btn btn-primary mt-4 min-h-11 px-4 text-sm">
                {th("queuesEmptyCta")} →
              </Link>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3">
              {queues.map((q) => (
                <li key={q.code} className="rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold tracking-[-0.01em]">{q.name}</h3>
                        <span className="rounded bg-bg px-2 py-0.5 font-mono text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
                          {q.code}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${QUEUE_STATUS_STYLE[q.status]}`}>
                          {tp(`status${q.status}`)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-fg-muted tabular-nums">
                        {tp("waiting", { count: q.waiting })} · {tp("servedToday", { count: q.servedToday })} · {tp("viewers", { count: q.viewers })}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/console/${q.code}`} className="btn btn-primary min-h-10 px-4 text-sm">
                      {th("openConsole")} →
                    </Link>
                    <Link href={`/display/${q.code}`} className="btn btn-quiet min-h-10 px-3.5 text-sm">
                      {th("openDisplay")}
                    </Link>
                    <Link href={`/poster/${q.code}`} className="btn btn-quiet min-h-10 px-3.5 text-sm">
                      {th("openPoster")}
                    </Link>
                    <Link href={`/join/${q.code}`} className="btn btn-quiet min-h-10 px-3.5 text-sm">
                      {th("openJoin")}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {recentItems.length > 0 && (
          <section className="mt-10 border-t border-hairline pt-8" aria-labelledby="home-recent-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="home-recent-title" className="text-xl font-semibold tracking-[-0.02em]">
                {th("recentTitle")}
              </h2>
              <Link href="/app" className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg">
                {th("viewAllPlaces")}
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
              {recentItems.map((item) => {
                const closedAt = item.closedAt ?? item.calledAt ?? item.issuedAt;
                return (
                  <li
                    key={`${item.queueCode}-${item.number}-${item.issuedAt}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-display text-2xl font-bold leading-none tabular-nums">{item.number}</span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {item.queueName}
                          {item.firstName ? ` · ${item.firstName}` : ""}
                        </p>
                        <p className="truncate text-xs text-fg-muted">
                          {item.desk && <span>{item.desk} · </span>}
                          <time className="tabular-nums">{formatTime(closedAt)}</time>
                        </p>
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ACTIVITY_STATUS_STYLE[item.status]}`}>
                      {tcon(`ticketStatus${item.status}`)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
