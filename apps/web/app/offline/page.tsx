"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Ticket, type TicketState } from "@/components/Ticket";
import { type TicketStatus, type TicketView } from "@/lib/api";
import { ticketCache } from "@/lib/storage";

const STATE: Record<TicketStatus, TicketState> = {
  WAITING: "waiting",
  CALLED: "called",
  SERVED: "served",
  NO_SHOW: "noShow",
  CANCELLED: "cancelled",
};

/** Offline fallback precached by Serwist: shows the last known ticket with an offline badge. */
export default function OfflinePage() {
  const t = useTranslations("offline");
  const tt = useTranslations("ticket");
  const [latest, setLatest] = useState<{ token: string; view: TicketView } | null>(null);

  useEffect(() => {
    setLatest(ticketCache.latest<TicketView>());
  }, []);

  const ticket = latest?.view;

  return (
    <>
      <Header account={false} menu={false} />
      <main className="mx-auto w-full max-w-md px-5 pb-20">
        <div className="mt-6 flex items-center gap-2">
          <span className="rounded-full bg-hairline px-3 py-1 text-xs font-semibold text-fg-muted">{t("badge")}</span>
        </div>

        <h1 className="mt-4 text-3xl leading-tight font-semibold tracking-[-0.03em]">{t("title")}</h1>
        <p className="mt-2 text-fg-muted">{ticket ? t("body") : t("emptyBody")}</p>

        {ticket && (
          <div className="mt-6">
            <p className="mb-3 text-sm text-fg-muted">
              {tt("queue")}: <span className="font-semibold text-fg">{ticket.queueName}</span>
            </p>
            <Ticket
              number={ticket.number}
              state={STATE[ticket.status]}
              top={ticket.status === "CALLED" ? tt("calledTitle") : tt("yourTicket")}
              ahead={ticket.status === "WAITING" && ticket.ahead > 0 ? ticket.ahead : undefined}
              bottom={
                ticket.status === "WAITING" ? (
                  <span>{ticket.ahead > 0 ? tt("aheadLabel") : tt("next")}</span>
                ) : ticket.status === "CALLED" ? (
                  <span className="text-xl font-semibold">
                    {ticket.desk ? tt("calledBody", { desk: ticket.desk }) : tt("calledBodyNoDesk")}
                  </span>
                ) : (
                  <span className="stamp text-sm">
                    {ticket.status === "SERVED"
                      ? tt("stamp")
                      : ticket.status === "NO_SHOW"
                        ? tt("noShow")
                        : tt("cancelled")}
                  </span>
                )
              }
            />
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (latest?.token) {
                window.location.href = `/waitless/t/${latest.token}`;
              } else {
                window.location.reload();
              }
            }}
          >
            {t("retry")}
          </button>
          <Link href="/" className="btn btn-quiet">
            {t("backHome")}
          </Link>
        </div>
      </main>
    </>
  );
}
