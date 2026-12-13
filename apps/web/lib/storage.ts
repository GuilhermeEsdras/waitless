"use client";

// Small pieces of state kept on the device: staff keys and the ticket taken per queue.
const safe = <T>(fn: () => T, fallback: T) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

export const staffKeys = {
  get: (code: string) => safe(() => localStorage.getItem(`waitless:staff:${code}`), null),
  set: (code: string, key: string) => safe(() => localStorage.setItem(`waitless:staff:${code}`, key), undefined),
  /** Every staff key on this device, so the dashboard can offer to claim queues made before sign-in. */
  all: () =>
    safe(
      () =>
        Object.keys(localStorage)
          .filter((k) => k.startsWith("waitless:staff:"))
          .map((k) => ({ code: k.slice("waitless:staff:".length), staffKey: localStorage.getItem(k) ?? "" })),
      [] as { code: string; staffKey: string }[],
    ),
};

/** The organization picked on the dashboard, for accounts that belong to more than one. */
export const currentOrganization = {
  get: () => safe(() => localStorage.getItem("waitless:organization"), null),
  set: (id: string) => safe(() => localStorage.setItem("waitless:organization", id), undefined),
};

// The paired TV's token. It can only read which queue to show, so local storage is fine, and it
// is what lets the board survive a reload or a power cut.
export const displayToken = {
  get: () => safe(() => localStorage.getItem("waitless:display"), null),
  set: (token: string) => safe(() => localStorage.setItem("waitless:display", token), undefined),
  clear: () => safe(() => localStorage.removeItem("waitless:display"), undefined),
};

const notifyTicketsChanged = () => safe(() => window.dispatchEvent(new Event("waitless:tickets-changed")), undefined);

export const myTickets = {
  get: (code: string) =>
    safe(
      () =>
        JSON.parse(localStorage.getItem(`waitless:ticket:${code.toUpperCase()}`) ?? "null") as {
          token: string;
          number: string;
        } | null,
      null,
    ),
  set: (code: string, ticket: { token: string; number: string }) =>
    safe(() => {
      localStorage.setItem(`waitless:ticket:${code.toUpperCase()}`, JSON.stringify(ticket));
      notifyTicketsChanged();
    }, undefined),
  clear: (code: string) =>
    safe(() => {
      localStorage.removeItem(`waitless:ticket:${code.toUpperCase()}`);
      notifyTicketsChanged();
    }, undefined),
  all: () =>
    safe(
      () => {
        const items: { code: string; token: string; number: string }[] = [];
        for (const key of Object.keys(localStorage)) {
          if (!key.startsWith("waitless:ticket:")) continue;
          const parsed = JSON.parse(localStorage.getItem(key) ?? "null") as { token?: string; number?: string } | null;
          if (parsed?.token && parsed?.number) {
            items.push({ code: key.slice("waitless:ticket:".length), token: parsed.token, number: parsed.number });
          }
        }
        return items;
      },
      [] as { code: string; token: string; number: string }[],
    ),
};

export const selectedDesk = {
  get: (code: string) =>
    safe(() => localStorage.getItem(`waitless:desk:${code}`) ?? localStorage.getItem("waitless:desk") ?? "", ""),
  set: (code: string, desk: string) =>
    safe(() => {
      localStorage.setItem(`waitless:desk:${code}`, desk);
      localStorage.setItem("waitless:desk", desk);
    }, undefined),
};

export const ticketCache = {
  get: <T>(token: string) =>
    safe(() => JSON.parse(localStorage.getItem(`waitless:ticket-cache:${token}`) ?? "null") as T | null, null),
  set: <T>(token: string, view: T) =>
    safe(() => {
      localStorage.setItem(`waitless:ticket-cache:${token}`, JSON.stringify(view));
      localStorage.setItem("waitless:ticket-latest", JSON.stringify({ token, view }));
    }, undefined),
  latest: <T>() =>
    safe(
      () => JSON.parse(localStorage.getItem("waitless:ticket-latest") ?? "null") as { token: string; view: T } | null,
      null,
    ),
  clear: (token: string) =>
    safe(() => {
      localStorage.removeItem(`waitless:ticket-cache:${token}`);
      const latest = JSON.parse(localStorage.getItem("waitless:ticket-latest") ?? "null") as { token?: string } | null;
      if (latest?.token === token) localStorage.removeItem("waitless:ticket-latest");
    }, undefined),
};

/** Absolute link inside this app, including the /waitless base path. */
export const appUrl = (path: string) => `${window.location.origin}/waitless${path}`;
