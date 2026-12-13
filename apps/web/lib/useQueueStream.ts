"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { API_URL } from "./api";

export type QueueUpdate = {
  queueId: string;
  sequence: number;
  type: string;
  number: string | null;
  desk: string | null;
  occurredAt: string;
};

export type QueueStatsUpdate = {
  queueId: string;
  averageServiceSeconds: number;
  sampleCount: number;
  updatedAt: string;
};

export type StreamOptions = {
  role?: "viewer" | "staff" | "display";
  onViewers?: (count: number) => void;
  onStats?: (stats: QueueStatsUpdate) => void;
};

/**
 * Opens the queue's SSE stream and calls `onUpdate` for each event. The caller refetches its snapshot
 * on every event and after every reconnect, so it stays correct after sleeps, network switches and deploys.
 */
export function useQueueStream(
  queueId: string | undefined,
  onUpdate: (update: QueueUpdate | null) => void,
  options?: StreamOptions,
) {
  const [connected, setConnected] = useState(false);
  // Always the caller's latest functions, without reopening the stream when they change.
  const update = useEffectEvent(onUpdate);
  const viewers = useEffectEvent((count: number) => options?.onViewers?.(count));
  const stats = useEffectEvent((data: QueueStatsUpdate) => options?.onStats?.(data));
  const role = options?.role ?? "viewer";

  useEffect(() => {
    if (!queueId) return;
    const query = role !== "viewer" ? `?role=${encodeURIComponent(role)}` : "";
    const source = new EventSource(`${API_URL}/api/streams/queues/${queueId}${query}`);
    source.addEventListener("open", () => {
      setConnected(true);
      update(null);
    });
    source.addEventListener("error", () => setConnected(false));
    source.addEventListener("queue", (event) => update(JSON.parse((event as MessageEvent).data)));
    source.addEventListener("viewers", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { viewers: number };
        viewers(data.viewers);
      } catch {
        // Ignore malformed payloads.
      }
    });
    source.addEventListener("stats", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as QueueStatsUpdate;
        stats(data);
      } catch {
        // Ignore malformed payloads.
      }
    });
    const refresh = () => document.visibilityState === "visible" && update(null);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      source.close();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [queueId, role]);

  return connected;
}
