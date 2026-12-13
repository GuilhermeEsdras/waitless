"use client";

import { useLocale, useTranslations } from "next-intl";
import type { RecentTicket } from "@/lib/api";

/** Tickets closed today, newest first. */
export function RecentList({ tickets }: { tickets: RecentTicket[] }) {
  const t = useTranslations("console");
  const tc = useTranslations("common");
  const locale = useLocale();
  if (tickets.length === 0) return <p className="py-6 text-center text-sm text-fg-muted">{t("recentEmpty")}</p>;
  return (
    <ul className="divide-y divide-hairline">
      {tickets.map((ticket) => (
        <li key={`${ticket.number}-${ticket.issuedAt}`} className="row-in flex items-center gap-3 py-2.5 text-sm">
          <span className="w-16 shrink-0 font-display text-2xl leading-none font-bold tabular-nums">
            {ticket.number}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{ticket.firstName ?? tc("queueCode")}</span>
            {ticket.desk && <span className="block truncate text-xs text-fg-muted">{ticket.desk}</span>}
          </span>
          <span className="text-right text-xs text-fg-muted tabular-nums">
            <span className={`block font-semibold ${ticket.status === "NO_SHOW" ? "text-danger" : "text-fg"}`}>
              {t(`ticketStatus${ticket.status}`)}
            </span>
            <time>
              {new Date(ticket.closedAt ?? ticket.calledAt ?? ticket.issuedAt).toLocaleTimeString(locale, {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          </span>
        </li>
      ))}
    </ul>
  );
}
