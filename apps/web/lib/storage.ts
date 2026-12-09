"use client";

// Small pieces of state kept on the device: staff keys and the ticket taken per queue.
const safe = <T,>(fn: () => T, fallback: T) => {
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

export const myTickets = {
  get: (code: string) =>
    safe(() => JSON.parse(localStorage.getItem(`waitless:ticket:${code}`) ?? "null") as { token: string; number: string } | null, null),
  set: (code: string, ticket: { token: string; number: string }) =>
    safe(() => localStorage.setItem(`waitless:ticket:${code}`, JSON.stringify(ticket)), undefined),
  clear: (code: string) => safe(() => localStorage.removeItem(`waitless:ticket:${code}`), undefined),
};

/** Absolute link inside this app, including the /waitless base path. */
export const appUrl = (path: string) => `${window.location.origin}/waitless${path}`;
