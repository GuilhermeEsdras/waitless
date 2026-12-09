"use client";

import { useEffect, useState } from "react";
import { ApiError, api, type TicketView } from "./api";
import { myTickets, ticketCache } from "./storage";

export type ActiveTicket = {
  token: string;
  queueCode: string;
  queueName: string;
  number: string;
  status: "WAITING" | "CALLED";
  ahead: number;
  desk: string | null;
  offline: boolean;
};

type Candidate = {
  code: string;
  token: string;
  number: string;
};

let currentTickets: ActiveTicket[] = [];
let inFlight: Promise<ActiveTicket[]> | null = null;
let updatingStorage = false;
const listeners = new Set<(tickets: ActiveTicket[]) => void>();

function emit(tickets: ActiveTicket[]) {
  currentTickets = tickets;
  for (const listener of listeners) listener(tickets);
}

function isLiveStatus(status: TicketView["status"]): status is "WAITING" | "CALLED" {
  return status === "WAITING" || status === "CALLED";
}

function sortTickets(list: ActiveTicket[]): ActiveTicket[] {
  return [...list].sort((a, b) => {
    if (a.status !== b.status) return a.status === "CALLED" ? -1 : 1;
    if (a.ahead !== b.ahead) return a.ahead - b.ahead;
    return a.number.localeCompare(b.number);
  });
}

function toActive(token: string, view: TicketView, offline: boolean): ActiveTicket {
  return {
    token,
    queueCode: view.queueCode,
    queueName: view.queueName,
    number: view.number,
    status: view.status === "CALLED" ? "CALLED" : "WAITING",
    ahead: view.ahead,
    desk: view.desk ?? null,
    offline,
  };
}

function collectCandidates(): Candidate[] {
  const byToken = new Map<string, Candidate>();
  for (const entry of myTickets.all()) {
    byToken.set(entry.token, entry);
  }
  const latest = ticketCache.latest<TicketView>();
  if (latest && isLiveStatus(latest.view.status) && !byToken.has(latest.token)) {
    byToken.set(latest.token, {
      code: latest.view.queueCode.toUpperCase(),
      token: latest.token,
      number: latest.view.number,
    });
  }
  return Array.from(byToken.values());
}

function seedCached(candidates: Candidate[]): ActiveTicket[] {
  const seeded: ActiveTicket[] = [];
  for (const candidate of candidates) {
    const cached = ticketCache.get<TicketView>(candidate.token);
    if (cached && isLiveStatus(cached.status)) {
      seeded.push(toActive(candidate.token, cached, false));
    }
  }
  return sortTickets(seeded);
}

/**
 * Validates saved device tickets against the API, drops ended/missing tickets silently, and keeps
 * offline fallback entries when the network is unreachable.
 */
export async function refreshActiveTickets(): Promise<ActiveTicket[]> {
  if (typeof window === "undefined") return [];
  const candidates = collectCandidates();
  if (candidates.length === 0) {
    if (currentTickets.length > 0) emit([]);
    return [];
  }

  const seeded = seedCached(candidates);
  if (seeded.length > 0 && currentTickets.length === 0) {
    emit(seeded);
  }

  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      const results = await Promise.all(
        candidates.map(async (candidate): Promise<ActiveTicket | null> => {
          try {
            const view = await api.ticket(candidate.token);
            if (isLiveStatus(view.status)) {
              updatingStorage = true;
              try {
                ticketCache.set(candidate.token, view);
                const existing = myTickets.get(view.queueCode);
                if (!existing || existing.token !== candidate.token || existing.number !== view.number) {
                  myTickets.set(view.queueCode, { token: candidate.token, number: view.number });
                }
              } finally {
                updatingStorage = false;
              }
              return toActive(candidate.token, view, false);
            }
            updatingStorage = true;
            try {
              myTickets.clear(view.queueCode);
              ticketCache.clear(candidate.token);
            } finally {
              updatingStorage = false;
            }
            return null;
          } catch (err) {
            if (err instanceof ApiError && err.code === "TICKET_NOT_FOUND") {
              updatingStorage = true;
              try {
                myTickets.clear(candidate.code);
                ticketCache.clear(candidate.token);
              } finally {
                updatingStorage = false;
              }
              return null;
            }
            const cached = ticketCache.get<TicketView>(candidate.token);
            if (cached && isLiveStatus(cached.status)) {
              return toActive(candidate.token, cached, true);
            }
            return {
              token: candidate.token,
              queueCode: candidate.code,
              queueName: candidate.code,
              number: candidate.number,
              status: "WAITING",
              ahead: 0,
              desk: null,
              offline: true,
            };
          }
        }),
      );
      const next = sortTickets(results.filter((item): item is ActiveTicket => item !== null));
      emit(next);
      return next;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

export function useActiveTickets(): ActiveTicket[] {
  const [tickets, setTickets] = useState<ActiveTicket[]>([]);

  useEffect(() => {
    setTickets(currentTickets);
    listeners.add(setTickets);
    void refreshActiveTickets();

    const onChange = () => {
      if (!updatingStorage) void refreshActiveTickets();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refreshActiveTickets();
    };

    window.addEventListener("waitless:tickets-changed", onChange);
    window.addEventListener("storage", onChange);
    window.addEventListener("focus", onChange);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      listeners.delete(setTickets);
      window.removeEventListener("waitless:tickets-changed", onChange);
      window.removeEventListener("storage", onChange);
      window.removeEventListener("focus", onChange);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return tickets;
}
