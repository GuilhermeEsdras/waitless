// Thin client for the Waitless API. Commands carry an Idempotency-Key, so a retry never duplicates.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export type QueueStatus = "OPEN" | "PAUSED" | "CLOSED";
export type TicketStatus = "WAITING" | "CALLED" | "SERVED" | "NO_SHOW" | "CANCELLED";

export type Called = { number: string; desk: string | null; calledAt: string };
export type Board = {
  queueId: string;
  code: string;
  name: string;
  status: QueueStatus;
  sequence: number;
  nowServing: Called[];
  waiting: string[];
  servedToday: number;
};
export type Console = { board: Board; waiting: { number: string; firstName: string | null; issuedAt: string }[] };
export type TicketView = {
  number: string;
  status: TicketStatus;
  queueId: string;
  queueCode: string;
  queueName: string;
  queueStatus: QueueStatus;
  ahead: number;
  desk: string | null;
  issuedAt: string;
  calledAt: string | null;
};
export type CreatedQueue = { queueId: string; code: string; name: string; staffKey: string };
export type IssuedTicket = { token: string; number: string; queueCode: string };

export type ErrorCode =
  | "QUEUE_NOT_FOUND"
  | "TICKET_NOT_FOUND"
  | "QUEUE_NOT_OPEN"
  | "QUEUE_FULL"
  | "ILLEGAL_TRANSITION"
  | "INVALID_INPUT"
  | "STAFF_KEY_INVALID"
  | "NETWORK"
  | "UNKNOWN";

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
    call<{ number: string } | undefined>(`/queues/${code}/call-next`, {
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
