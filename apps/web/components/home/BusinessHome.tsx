"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Header } from "@/components/Header";
import { QueueStatusTag, QueueTicket } from "@/components/places/QueueTicket";
import { ServiceRow, serviceKey } from "@/components/places/ServiceRow";
import { StatBand } from "@/components/places/StatBand";
import { QrCodeIcon, TelevisionSimpleIcon } from "@/components/ui/icons";
import { Select } from "@/components/ui/Select";
import { type ActivityItem, type Membership, type Organization, type QueueSummary } from "@/lib/api";
import { type ActiveTicket } from "@/lib/useActiveTickets";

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

  const openQueues = queues.filter((q) => q.status === "OPEN").length;
  const totalWaiting = queues.reduce((sum, q) => sum + q.waiting, 0);
  const totalServed = queues.reduce((sum, q) => sum + q.servedToday, 0);
  const totalViewers = queues.reduce((sum, q) => sum + q.viewers, 0);
  const recentItems = activity.slice(0, 5);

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
              <p className="font-mono text-xs tracking-[0.16em] text-fg-muted uppercase">{th("businessEyebrow")}</p>
              <h1 className="mt-1 text-4xl font-semibold tracking-[-0.03em]">{organization.name}</h1>
              <p className="mt-1.5 text-sm text-fg-muted">{th("businessLead")}</p>
            </div>
            {memberships.length > 1 && (
              <Select
                label={th("switchBusiness")}
                hideLabel
                className="min-h-11 max-w-64"
                value={organization.id}
                options={memberships.map((m) => ({ value: m.id, label: m.name }))}
                disabled={switching}
                onChange={onSwitchOrg}
              />
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/app" className="btn btn-primary min-h-11 px-4 text-sm">
              {th("managePlaces")}{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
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
          <section aria-label={ta("region")} className="mt-7 grid gap-2.5">
            <p className="font-mono text-xs tracking-[0.16em] text-fg-muted uppercase">{th("activeTicketsTitle")}</p>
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
                    <span className="font-display text-3xl leading-none font-extrabold tabular-nums">
                      {ticket.number}
                    </span>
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
                  <span className="shrink-0 text-sm font-semibold">{called ? ta("openCalled") : ta("open")} →</span>
                </Link>
              );
            })}
          </section>
        )}

        <StatBand
          className="mt-8"
          label={th("businessEyebrow")}
          waiting={{ label: th("metricWaiting"), value: totalWaiting }}
          stats={[
            { label: th("metricOpenQueues"), value: openQueues, suffix: ` / ${queues.length}` },
            { label: th("metricServed"), value: totalServed },
            { label: th("metricWatching"), value: totalViewers, live: totalViewers > 0 },
          ]}
        />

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
            <div className="panel mt-4 p-5">
              <p className="text-fg-muted">{th("queuesEmpty")}</p>
              <Link href="/app" className="btn btn-primary mt-4 min-h-11 px-4 text-sm">
                {th("queuesEmptyCta")} →
              </Link>
            </div>
          ) : (
            <ul className="mt-4 grid gap-5">
              {queues.map((q) => (
                <li key={q.code}>
                  <QueueTicket letter={q.prefix} status={q.status} waiting={q.waiting}>
                    <div>
                      <h3 className="text-xl leading-tight font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">
                        {q.name}
                      </h3>
                      <p className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm text-fg-muted tabular-nums">
                        <QueueStatusTag status={q.status} label={tp(`status${q.status}`)} />
                        <span className="font-mono tracking-wider">{q.code}</span>
                        <span>{tp("waiting", { count: q.waiting })}</span>
                        <span>{tp("servedToday", { count: q.servedToday })}</span>
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                      <Link href={`/console/${q.code}`} className="btn btn-primary col-span-2 min-h-11">
                        {th("openConsole")}
                      </Link>
                      <Link
                        href={`/display/${q.code}`}
                        className="btn btn-quiet min-h-11 px-3 whitespace-nowrap sm:px-5"
                      >
                        <TelevisionSimpleIcon size={16} />
                        {th("openDisplay")}
                      </Link>
                      <Link
                        href={`/poster/${q.code}`}
                        className="btn btn-quiet min-h-11 px-3 whitespace-nowrap sm:px-5"
                      >
                        <QrCodeIcon size={16} />
                        {th("openPoster")}
                      </Link>
                      <Link href={`/join/${q.code}`} className="btn btn-quiet col-span-2 min-h-11">
                        {th("openJoin")}
                      </Link>
                    </div>
                  </QueueTicket>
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
              <Link
                href="/app"
                className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg"
              >
                {th("viewAllPlaces")}
              </Link>
            </div>
            <ul className="panel mt-4 divide-y divide-hairline">
              {recentItems.map((item) => (
                <ServiceRow key={serviceKey(item)} item={item} />
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
