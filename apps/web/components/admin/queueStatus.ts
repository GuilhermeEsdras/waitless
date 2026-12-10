import type { QueueStatus } from "@/lib/api";

export const QUEUE_STATUS_STYLE: Record<QueueStatus, string> = {
  OPEN: "bg-accent/10 text-accent",
  PAUSED: "bg-hairline text-fg",
  CLOSED: "bg-hairline text-fg-muted",
};

export function toQueueStatus(raw: string): QueueStatus {
  return raw === "OPEN" || raw === "PAUSED" || raw === "CLOSED" ? raw : "CLOSED";
}
