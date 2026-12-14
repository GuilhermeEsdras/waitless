import type { BadgeTone } from "@/components/atoms/Badge";
import type { QueueStatus } from "@/lib/api";

export const QUEUE_STATUS_TONE: Record<QueueStatus, BadgeTone> = {
  OPEN: "accent",
  PAUSED: "neutral",
  CLOSED: "muted",
};

export function toQueueStatus(raw: string): QueueStatus {
  return raw === "OPEN" || raw === "PAUSED" || raw === "CLOSED" ? raw : "CLOSED";
}
