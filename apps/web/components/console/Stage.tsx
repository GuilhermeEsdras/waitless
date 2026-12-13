"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Spinner } from "@/components/Spinner";
import { BellRingingIcon, CheckIcon, DotsThreeIcon, UserMinusIcon } from "@/components/ui/icons";
import { Menu, MenuItem } from "@/components/ui/Menu";
import type { Called } from "@/lib/api";

export type TicketAction = "serve" | "recall" | "no-show" | "cancel";
type Act = (number: string, action: TicketAction) => void;

/** The key under which the console marks one action on one ticket as running. */
export const actionKey = (number: string, action: TicketAction) => `${action}-${number}`;

/**
 * The part of the console staff look at all day: who they are serving, what to do with them and,
 * torn off below, the button that calls the next one.
 */
export function Stage({
  current,
  facts,
  busyAction,
  onAct,
  children,
}: {
  current?: Called;
  /** Served today, pace: one short line. */
  facts: string;
  busyAction: string | null;
  onAct: Act;
  children: ReactNode;
}) {
  const t = useTranslations("console");
  const action = (kind: TicketAction, label: string, icon: ReactNode, className: string) => {
    const running = current && busyAction === actionKey(current.number, kind);
    return (
      <button
        type="button"
        className={`btn grow px-3 text-sm whitespace-nowrap sm:grow-0 sm:text-base ${className}`}
        disabled={!current || busyAction !== null}
        aria-busy={running}
        onClick={() => current && onAct(current.number, kind)}
      >
        {running ? <Spinner className="size-5" /> : icon}
        {label}
      </button>
    );
  };

  return (
    <section className="stage" aria-labelledby="now-serving">
      <div className="stage-top">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="now-serving" className="font-medium">
            {t("nowServing")}
            {current?.desk && <span className="opacity-75"> · {current.desk}</span>}
          </h2>
          <p className="text-sm tabular-nums opacity-75">{facts}</p>
        </div>
        <div className="mt-5 overflow-hidden">
          <p
            key={current ? `${current.number}-${current.calledAt}` : "none"}
            aria-hidden={!current}
            className={`ticket-number roll-in text-[clamp(5.5rem,24vw,10rem)] ${current ? "" : "opacity-50"}`}
          >
            {current?.number ?? "···"}
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 sm:grid sm:grid-cols-3">
          {action("serve", t("served"), <CheckIcon size={20} />, "btn-ink basis-full")}
          {action("recall", t("recall"), <BellRingingIcon size={20} />, "btn-ink")}
          {action("no-show", t("noShow"), <UserMinusIcon size={20} />, "btn-ink")}
        </div>
      </div>
      <div className="stage-bottom">{children}</div>
    </section>
  );
}

/** Tickets being served at the other desks, so anyone can finish one from any device. */
export function OtherDesks({
  tickets,
  busyAction,
  onAct,
}: {
  tickets: Called[];
  busyAction: string | null;
  onAct: Act;
}) {
  const t = useTranslations("console");
  if (tickets.length === 0) return null;
  const busy = busyAction !== null;
  return (
    <section aria-labelledby="other-desks">
      <h2 id="other-desks" className="text-lg font-semibold tracking-[-0.02em]">
        {t("atDesks")}
      </h2>
      <ul className="mt-2 divide-y divide-hairline border-y border-hairline">
        {tickets.map((ticket) => (
          <li key={ticket.number} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
              <span className="block w-20 shrink-0 font-display text-3xl leading-none font-bold tabular-nums">
                {ticket.number}
              </span>
              <span className="block truncate text-sm text-fg-muted sm:text-base">{ticket.desk ?? t("noDesk")}</span>
            </span>
            <button
              type="button"
              className="btn btn-quiet min-h-11"
              disabled={busy}
              aria-busy={busyAction === actionKey(ticket.number, "serve")}
              aria-label={`${t("served")}: ${ticket.number}`}
              onClick={() => onAct(ticket.number, "serve")}
            >
              {busyAction === actionKey(ticket.number, "serve") ? (
                <Spinner className="size-4" />
              ) : (
                <CheckIcon size={16} />
              )}
              {t("served")}
            </button>
            <Menu
              trigger={
                <button
                  type="button"
                  className="icon-btn"
                  disabled={busy}
                  aria-label={t("ticketActions", { number: ticket.number })}
                >
                  <DotsThreeIcon size={24} weight="bold" />
                </button>
              }
            >
              <MenuItem icon={<BellRingingIcon size={20} />} onSelect={() => onAct(ticket.number, "recall")}>
                {t("recall")}
              </MenuItem>
              <MenuItem icon={<UserMinusIcon size={20} />} onSelect={() => onAct(ticket.number, "no-show")}>
                {t("noShow")}
              </MenuItem>
            </Menu>
          </li>
        ))}
      </ul>
    </section>
  );
}
