import type { components } from "../generated/api";

type Schema = components["schemas"];
export type Ticket = Schema["TicketView"];
export type Receipt = Schema["TicketResponse"];
export type Session = { code: string; key: string } | Receipt;
export type Storage = {
  read(): Promise<Session | null>;
  write(session: Session): Promise<void>;
};

export function queueCode(input: string) {
  const match = /^(?:https:\/\/lab\.esdras\.tech\/waitless\/join\/)?([a-zA-Z2-9]{6})\/?$/.exec(input.trim());
  return match?.[1].toUpperCase() ?? null;
}

export function waitMinutes(ahead: number, seconds?: number | null) {
  return ahead > 0 && seconds && seconds > 0 ? Math.max(1, Math.round((ahead * seconds) / 60)) : null;
}

export function isActive(status: Ticket["status"]) {
  return status === "WAITING" || status === "CALLED";
}

export function createApi(origin: string, send = fetch) {
  const base = origin.replace(/\/$/, "") + "/api";
  async function request<T>(path: string, method = "GET", key?: string): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 75000);
    try {
      const response = await send(base + path, {
        method,
        signal: controller.signal,
        credentials: "omit",
        ...(key && { headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: "{}" }),
      });
      if (response.status === 503) throw new QueueError("SERVICE_UNAVAILABLE");
      if (response.status === 204 && method === "DELETE") return undefined as T;
      const data = (await response.json()) as T & { code?: string };
      if (!response.ok) throw new QueueError(data?.code || "UNKNOWN");
      if (!data || typeof data !== "object") throw new QueueError("NETWORK");
      return data;
    } catch (e) {
      if (e instanceof QueueError) throw e;
      throw new QueueError("NETWORK");
    } finally {
      clearTimeout(timer);
    }
  }
  const queue = (code: string) => "/queues/" + encodeURIComponent(code);
  const ticket = (token: string) => "/tickets/" + encodeURIComponent(token);
  return {
    async board(code: string) {
      const data = await request<Schema["Board"]>(queue(code) + "/board");
      if (
        data.code !== code ||
        typeof data.name !== "string" ||
        !Array.isArray(data.waiting) ||
        !["OPEN", "PAUSED", "CLOSED"].includes(data.status)
      )
        throw new QueueError("NETWORK");
      return data;
    },
    take: (code: string, key: string) => request<Receipt>(queue(code) + "/tickets", "POST", key),
    async ticket(token: string) {
      const data = await request<Ticket>(ticket(token));
      if (
        !data.queueId ||
        !data.number ||
        !Number.isInteger(data.ahead) ||
        !["WAITING", "CALLED", "CANCELLED", "NO_SHOW", "SERVED"].includes(data.status)
      )
        throw new QueueError("NETWORK");
      return data;
    },
    leave: (token: string) => request<void>(ticket(token), "DELETE"),
    stream: (id: string) => base + "/streams/queues/" + encodeURIComponent(id),
  };
}

export class QueueError extends Error {}

// Save the attempt before sending it. A timeout can occur after the API already issued a ticket.
export async function issueTicket(api: ReturnType<typeof createApi>, store: Storage, code: string, newKey: string) {
  const previous = await store.read();
  if (previous && "token" in previous) return previous;
  const attempt = previous?.code === code ? previous : { code, key: newKey };
  if (attempt !== previous) await store.write(attempt);
  const receipt = await api.take(code, attempt.key);
  if (!receipt.token || !receipt.number || receipt.queueCode !== code) throw new QueueError("NETWORK");
  await store.write(receipt);
  return receipt;
}
