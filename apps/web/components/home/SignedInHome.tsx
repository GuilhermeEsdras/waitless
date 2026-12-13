"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { staffKeys } from "@/lib/storage";
import { type ActiveTicket } from "@/lib/useActiveTickets";

export function SignedInHome({
  email,
  isAdmin = false,
  activeTickets,
}: {
  email: string;
  isAdmin?: boolean;
  activeTickets: ActiveTicket[];
}) {
  const th = useTranslations("homeHub");
  const ta = useTranslations("activeTicket");
  const tc = useTranslations("common");
  const tt = useTranslations("ticket");
  const [deviceQueues, setDeviceQueues] = useState(0);

  useEffect(() => {
    setDeviceQueues(staffKeys.all().length);
  }, []);

  return (
    <>
      <Header />
      <main className="relative isolate mx-auto w-full max-w-3xl px-5 pb-24">
        <div className="aurora opacity-60" aria-hidden />

        <div className="stagger pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-medium text-fg shadow-[inset_0_0_0_1px_var(--hairline)]">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
              <span>{th("signedInAs", { email })}</span>
            </span>
            <Link
              href="/account"
              className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg"
            >
              {th("menuAccount")}
            </Link>
          </div>

          <h1 className="mt-5 text-[clamp(2rem,5vw,3rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance">
            {th("welcomeTitle")}
          </h1>
          <p className="mt-3 max-w-[56ch] text-base text-fg-muted">{th("welcomeLead")}</p>
        </div>

        {activeTickets.length > 0 && (
          <section role="region" aria-label={ta("region")} className="mt-7 grid gap-3">
            <p className="font-mono text-xs tracking-[0.16em] text-fg-muted uppercase">{th("activeTicketsTitle")}</p>
            {activeTickets.map((ticket) => {
              const called = ticket.status === "CALLED";
              return (
                <Link
                  key={ticket.token}
                  href={`/t/${ticket.token}`}
                  className={
                    called
                      ? "flex items-center justify-between gap-4 rounded-lg bg-[var(--color-cobalt)] p-4 text-white shadow-[var(--shadow-lift)]"
                      : "flex items-center justify-between gap-4 rounded-lg bg-surface p-4 text-fg shadow-[inset_0_0_0_1px_var(--hairline)] hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
                  }
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-display text-3xl leading-none font-extrabold tabular-nums">
                      {ticket.number}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{ticket.queueName}</p>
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

        <section className="mt-8 rounded-[var(--radius-lg)] bg-surface p-6 shadow-[var(--shadow-ticket),inset_0_0_0_1px_var(--hairline)]">
          <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">{th("welcomeEyebrow")}</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em]">{th("setupTitle")}</h2>
          <p className="mt-2 max-w-[54ch] text-fg-muted">{th("setupBody")}</p>
          {deviceQueues > 0 && (
            <p className="mt-3 rounded-md bg-bg px-3.5 py-2.5 text-sm text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
              {th("claimableHint", { count: deviceQueues })}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/app" className="btn btn-primary">
              {th("setupCta")}{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
            </Link>
            <Link href="/new" className="btn btn-quiet">
              {th("quickQueueTitle")}
            </Link>
            {isAdmin && (
              <Link href="/admin" className="btn btn-quiet">
                {th("menuAdmin")} →
              </Link>
            )}
          </div>
        </section>

        <section className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link
            href="/join/DEMO42"
            className="rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
          >
            <p className="font-semibold">{th("demoTitle")}</p>
            <p className="mt-1 text-sm text-fg-muted">{th("demoBody")}</p>
          </Link>
          <Link
            href="/docs"
            className="rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
          >
            <p className="font-semibold">{th("docsTitle")}</p>
            <p className="mt-1 text-sm text-fg-muted">{th("docsBody")}</p>
          </Link>
        </section>
      </main>
    </>
  );
}
