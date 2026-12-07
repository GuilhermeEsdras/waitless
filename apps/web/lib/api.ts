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

// Problem responses carry one of the API's error codes. NETWORK and UNKNOWN are client-side only.
export type ErrorCode = Schemas["ErrorCode"] | "NETWORK" | "UNKNOWN";

export class ApiError extends Error {
  constructor(public readonly code: ErrorCode) {
    super(code);
  }
}

export const newIdempotencyKey = () => crypto.randomUUID();

async function call<T>(path: string, init: RequestInit & { staffKey?: string; idempotencyKey?: string } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (init.staffKey) headers.set("X-Staff-Key", init.staffKey);
  if (init.idempotencyKey) headers.set("Idempotency-Key", init.idempotencyKey);
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ApiError("NETWORK");
  }
  if (response.status === 204) return undefined as T;
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new ApiError((problem.code as ErrorCode) ?? "UNKNOWN");
  }
  return response.json() as Promise<T>;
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
