"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { type ActiveTicket, useActiveTickets } from "@/lib/useActiveTickets";

const HIDDEN_PREFIXES = ["/t", "/display", "/poster", "/console", "/offline"];
const DISMISS_KEY = "waitless:dismissed-ticket";

function matchesPrefix(pathname: string | null, prefix: string): boolean {
  if (!pathname) return false;
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function positionLabel(
  ticket: ActiveTicket,
  tc: ReturnType<typeof useTranslations<"common">>,
  tt: ReturnType<typeof useTranslations<"ticket">>,
  ta: ReturnType<typeof useTranslations<"activeTicket">>,
): string {
  if (ticket.status === "CALLED") {
    return ticket.desk ? tt("calledBody", { desk: ticket.desk }) : tt("calledBodyNoDesk");
  }
  if (ticket.offline) return ta("offline");
  return tc("ahead", { count: ticket.ahead });
}

export function ActiveTicketPill() {
  const tickets = useActiveTickets();
  const pathname = usePathname();
  const t = useTranslations("activeTicket");

  if (tickets.length === 0 || matchesPrefix(pathname, "/t")) return null;

  const primary = tickets[0];
  const called = primary.status === "CALLED";

  return (
    <Link
      href={`/t/${primary.token}`}
      aria-label={t("pillLabel", { number: primary.number, queue: primary.queueName })}
      className={
        called
          ? "inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-cobalt)] px-3 font-mono text-xs font-semibold text-white shadow-sm transition-transform active:scale-95"
          : "inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-3 font-mono text-xs font-semibold text-fg shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)] active:scale-95"
      }
    >
      <span className={`live-dot ${called ? "text-white" : "text-accent"}`} aria-hidden />
      <span className="tabular-nums">{primary.number}</span>
      {tickets.length > 1 && <span className="opacity-70">+{tickets.length - 1}</span>}
    </Link>
  );
}

export function ActiveTicketDock() {
  const tickets = useActiveTickets();
  const pathname = usePathname();
  const t = useTranslations("activeTicket");
  const tc = useTranslations("common");
  const tt = useTranslations("ticket");
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    try {
      setDismissedKey(sessionStorage.getItem(DISMISS_KEY));
    } catch {
      setDismissedKey(null);
    }
  }, []);

  if (pathname === "/" || HIDDEN_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) return null;

  const joinCode = pathname?.startsWith("/join/") ? pathname.slice("/join/".length).split("/")[0]?.toUpperCase() : null;
  const visible = joinCode ? tickets.filter((item) => item.queueCode.toUpperCase() !== joinCode) : tickets;

  if (visible.length === 0) return null;

  const primary = visible[0];
  const rest = visible.slice(1);
  const currentDismissKey = `${primary.token}:${primary.status}`;
  if (dismissedKey === currentDismissKey) return null;

  const called = primary.status === "CALLED";

  function dismiss() {
    setDismissedKey(currentDismissKey);
    try {
      sessionStorage.setItem(DISMISS_KEY, currentDismissKey);
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }

  return (
    <div
      role="region"
      aria-label={t("region")}
      className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto w-full max-w-md px-4 print:hidden"
    >
      <div
        className={
          called
            ? "pointer-events-auto rounded-[var(--radius-lg)] bg-[var(--color-cobalt)] p-3.5 text-white shadow-[var(--shadow-lift)] ring-1 ring-white/20"
            : "pointer-events-auto rounded-[var(--radius-lg)] bg-surface/95 p-3.5 text-fg shadow-[var(--shadow-ticket),inset_0_0_0_1px_var(--hairline)] backdrop-blur-md"
        }
      >
        <div className="flex items-center gap-3">
          <div
            className={
              called
                ? "flex min-w-[3.75rem] flex-col items-center justify-center rounded-[var(--radius-md)] bg-white/15 px-2.5 py-2"
                : "flex min-w-[3.75rem] flex-col items-center justify-center rounded-[var(--radius-md)] bg-bg px-2.5 py-2 shadow-[inset_0_0_0_1px_var(--hairline)]"
            }
          >
            <span className="font-display text-3xl leading-none font-extrabold tracking-[-0.02em] tabular-nums">
              {primary.number}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p
              className={`flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase ${called ? "text-white/90" : "text-fg-muted"}`}
            >
              <span className={`live-dot ${called ? "text-white" : "text-accent"}`} aria-hidden />
              <span>{called ? t("calledLabel") : t("waitingLabel")}</span>
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold">{primary.queueName}</p>
            <p className={`truncate text-xs ${called ? "text-white/90" : "text-fg-muted"}`}>
              {positionLabel(primary, tc, tt, t)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href={`/t/${primary.token}`}
              className={
                called
                  ? "inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-[#0e1525] transition-transform hover:bg-white/90 active:scale-95"
                  : "btn btn-primary min-h-10 px-3.5 text-sm"
              }
            >
              <span>{called ? t("openCalled") : t("open")}</span>
              <span className="arrow" aria-hidden>
                →
              </span>
            </Link>
            {!called && (
              <button
                type="button"
                onClick={dismiss}
                aria-label={t("dismiss")}
                className="inline-flex size-9 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-bg hover:text-fg"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden
                >
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {rest.length > 0 && (
          <div className={`mt-2.5 border-t pt-2 ${called ? "border-white/20" : "border-hairline"}`}>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className={`text-xs font-medium underline underline-offset-4 ${called ? "text-white/90" : "text-fg-muted hover:text-fg"}`}
            >
              {expanded ? t("hideMore") : t("more", { count: rest.length })}
            </button>
            {expanded && (
              <ul className="mt-2 grid gap-1.5">
                {rest.map((item) => (
                  <li key={item.token}>
                    <Link
                      href={`/t/${item.token}`}
                      className={
                        called
                          ? "flex items-center justify-between rounded-[var(--radius-sm)] bg-white/10 px-2.5 py-1.5 text-xs hover:bg-white/20"
                          : "flex items-center justify-between rounded-[var(--radius-sm)] bg-bg px-2.5 py-1.5 text-xs hover:shadow-[inset_0_0_0_1px_var(--hairline)]"
                      }
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="font-mono font-semibold tabular-nums">{item.number}</span>
                        <span className="truncate opacity-85">{item.queueName}</span>
                      </span>
                      <span className="shrink-0 font-semibold">
                        {item.status === "CALLED" ? t("openCalled") : tc("ahead", { count: item.ahead })} →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
