"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Header } from "@/components/Header";
import { type ActiveTicket } from "@/lib/useActiveTickets";

export function CustomerHome({ tickets }: { tickets: ActiveTicket[] }) {
  const th = useTranslations("homeHub");
  const ta = useTranslations("activeTicket");
  const tc = useTranslations("common");
  const tt = useTranslations("ticket");
  const hasCalled = tickets.some((ticket) => ticket.status === "CALLED");
  const inDemo = tickets.some((ticket) => ticket.queueCode.toUpperCase() === "DEMO42");

  const heading =
    tickets.length === 1
      ? th("customerTitleOne", { queue: tickets[0].queueName })
      : th("customerTitleMany", { count: tickets.length });

  return (
    <>
      <Header />
      <main className="relative isolate mx-auto w-full max-w-3xl px-5 pb-24">
        <div className="aurora opacity-70" aria-hidden />

        <div className="stagger pt-6">
          <p className="inline-flex items-center gap-2 rounded-full bg-surface/80 px-3 py-1 font-mono text-xs font-medium text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
            <span className="live-dot text-accent" aria-hidden />
            <span>{hasCalled ? th("customerCalledEyebrow") : th("customerEyebrow")}</span>
          </p>
          <h1 className="mt-4 text-[clamp(2rem,5vw,3rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance">
            {heading}
          </h1>
          <p className="mt-3 max-w-[56ch] text-base text-fg-muted">
            {hasCalled ? th("customerCalledLead") : th("customerLead")}
          </p>
        </div>

        <section role="region" aria-label={ta("region")} className="mt-8 grid gap-4">
          {tickets.map((ticket) => {
            const called = ticket.status === "CALLED";
            const position = called
              ? ticket.desk
                ? tt("calledBody", { desk: ticket.desk })
                : tt("calledBodyNoDesk")
              : ticket.offline
                ? ta("offline")
                : tc("ahead", { count: ticket.ahead });

            return (
              <div
                key={ticket.token}
                className={
                  called
                    ? "flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] bg-[var(--color-cobalt)] p-5 text-white shadow-[var(--shadow-lift)]"
                    : "flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] bg-surface p-5 text-fg shadow-[var(--shadow-ticket),inset_0_0_0_1px_var(--hairline)]"
                }
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className={
                      called
                        ? "flex min-w-[4.5rem] items-center justify-center rounded-[var(--radius-md)] bg-white/15 px-3 py-2.5"
                        : "flex min-w-[4.5rem] items-center justify-center rounded-[var(--radius-md)] bg-bg px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--hairline)]"
                    }
                  >
                    <span className="font-display text-4xl leading-none font-extrabold tracking-[-0.02em] tabular-nums">
                      {ticket.number}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase ${called ? "text-white/90" : "text-fg-muted"}`}
                    >
                      <span className={`live-dot ${called ? "text-white" : "text-accent"}`} aria-hidden />
                      <span>{called ? ta("calledLabel") : ta("waitingLabel")}</span>
                    </p>
                    <h2 className="mt-0.5 truncate text-lg font-semibold">{ticket.queueName}</h2>
                    <p className={`text-sm ${called ? "text-white/90" : "text-fg-muted"}`}>{position}</p>
                  </div>
                </div>

                <Link
                  href={`/t/${ticket.token}`}
                  className={
                    called
                      ? "inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#0e1525] transition-transform hover:bg-white/90 active:scale-95"
                      : "btn btn-primary min-h-12 px-5 text-sm"
                  }
                >
                  <span>{called ? ta("openCalled") : ta("open")}</span>
                  <span className="arrow" aria-hidden>
                    →
                  </span>
                </Link>
              </div>
            );
          })}
        </section>

        <section className="mt-12 border-t border-hairline pt-8" aria-label={th("customerExplore")}>
          <p className="font-mono text-xs tracking-[0.16em] text-fg-muted uppercase">{th("customerExplore")}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {!inDemo && (
              <Link
                href="/join/DEMO42"
                className="rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
              >
                <p className="font-semibold">{th("demoTitle")}</p>
                <p className="mt-1 text-sm text-fg-muted">{th("demoBody")}</p>
              </Link>
            )}
            <Link
              href="/new"
              className="rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
            >
              <p className="font-semibold">{th("quickQueueTitle")}</p>
              <p className="mt-1 text-sm text-fg-muted">{th("quickQueueBody")}</p>
            </Link>
            <Link
              href="/signin"
              className="rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
            >
              <p className="font-semibold">{th("menuSignIn")}</p>
              <p className="mt-1 text-sm text-fg-muted">{th("signInCardBody")}</p>
            </Link>
            <Link
              href="/docs"
              className="rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
            >
              <p className="font-semibold">{th("docsTitle")}</p>
              <p className="mt-1 text-sm text-fg-muted">{th("docsBody")}</p>
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
