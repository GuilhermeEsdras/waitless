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
