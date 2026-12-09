// Thin client for the Waitless API. Commands carry an Idempotency-Key, so a retry never duplicates.
import type { components } from "./api-schema";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

// Response types come from contracts/openapi/waitless-api.yaml (pnpm generate), which the API's
// OpenApiContractIT keeps in step with the code. Nothing here is written by hand.
type Schemas = components["schemas"];
export type Board = Schemas["Board"];
export type Called = Schemas["Called"];
export type Console = Schemas["Console"];
export type TicketView = Schemas["TicketView"];
export type CreatedQueue = Schemas["CreateQueueResponse"];
export type IssuedTicket = Schemas["TicketResponse"];
export type QueueStatus = Board["status"];
export type TicketStatus = TicketView["status"];
export type Session = Schemas["SessionView"];
export type Account = Schemas["AccountView"];

// Problem responses carry one of the API's error codes. NETWORK and UNKNOWN are client-side only.
export type ErrorCode = Schemas["ErrorCode"] | "NETWORK" | "UNKNOWN";

export class ApiError extends Error {
  constructor(public readonly code: ErrorCode) {
    super(code);
  }
}

export const newIdempotencyKey = () => crypto.randomUUID();

type CallInit = RequestInit & { staffKey?: string; idempotencyKey?: string; csrfToken?: string };

async function call<T>(path: string, init: CallInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (init.staffKey) headers.set("X-Staff-Key", init.staffKey);
  if (init.idempotencyKey) headers.set("Idempotency-Key", init.idempotencyKey);
  // Session calls prove they come from this app with the CSRF token the session handed out.
  if (init.csrfToken) headers.set("X-XSRF-TOKEN", init.csrfToken);
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ApiError("NETWORK");
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new ApiError((problem.code as ErrorCode) ?? "UNKNOWN");
  }
  // 202 and 204 answers carry no body.
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  board: (code: string) => call<Board>(`/queues/${code}/board`),
  ticket: (token: string) => call<TicketView>(`/tickets/${token}`),
  createQueue: (name: string, prefix: string) =>
    call<CreatedQueue>("/queues", { method: "POST", body: JSON.stringify({ name, prefix }) }),
  takeTicket: (code: string, idempotencyKey: string, firstName?: string) =>
    call<IssuedTicket>(`/queues/${code}/tickets`, { method: "POST", idempotencyKey, body: JSON.stringify({ firstName }) }),
  leave: (token: string) => call<void>(`/tickets/${token}`, { method: "DELETE" }),
  console: (code: string, staffKey: string) => call<Console>(`/queues/${code}/console`, { staffKey }),
  callNext: (code: string, staffKey: string, idempotencyKey: string, desk?: string) =>
    call<Schemas["CallNextResponse"] | undefined>(`/queues/${code}/call-next`, {
      method: "POST",
      staffKey,
      idempotencyKey,
      body: JSON.stringify({ desk }),
    }),
  walkIn: (code: string, staffKey: string, idempotencyKey: string, firstName: string) =>
    call<IssuedTicket>(`/queues/${code}/walk-ins`, { method: "POST", staffKey, idempotencyKey, body: JSON.stringify({ firstName }) }),
  ticketAction: (code: string, staffKey: string, number: string, action: "recall" | "serve" | "no-show" | "cancel") =>
    call<void>(`/queues/${code}/tickets/${number}/${action}`, { method: "POST", staffKey }),
  queueStatus: (code: string, staffKey: string, action: "open" | "pause" | "close") =>
    call<void>(`/queues/${code}/${action}`, { method: "POST", staffKey }),
};

// Accounts for owners and staff. The session lives in an HttpOnly cookie on the API, so the web
// never reads it; every POST here carries the CSRF token that session() hands out.
const withSession = { credentials: "include" } as const;

// Callers on one page (the header and the page itself) share a request that is still in flight:
// with no cookie yet, two parallel calls would start two sessions, and the CSRF token one caller
// holds would not match the cookie the other one left behind.
let pendingSession: Promise<Session> | undefined;
function session() {
  pendingSession ??= call<Session>("/auth/session", withSession).finally(() => {
    pendingSession = undefined;
  });
  return pendingSession;
}

export const auth = {
  session,
  requestLink: (csrfToken: string, email: string, locale: string) =>
    call<void>("/auth/magic-link", { ...withSession, method: "POST", csrfToken, body: JSON.stringify({ email, locale }) }),
  verifyLink: (csrfToken: string, token: string) =>
    call<Session>("/auth/magic-link/verify", { ...withSession, method: "POST", csrfToken, body: JSON.stringify({ token }) }),
  signOut: (csrfToken: string) => call<void>("/auth/sign-out", { ...withSession, method: "POST", csrfToken }),
  /** Google sign-in is a full-page trip through the API, which sends the browser back to /account. */
  googleUrl: `${API_URL}/oauth2/authorization/google`,
};
