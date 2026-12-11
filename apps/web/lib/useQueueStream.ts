"use client";

import { useEffect, useRef, useState } from "react";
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
  const callback = useRef(onUpdate);
  callback.current = onUpdate;
  const viewersCallback = useRef(options?.onViewers);
  viewersCallback.current = options?.onViewers;
  const statsCallback = useRef(options?.onStats);
  statsCallback.current = options?.onStats;
  const role = options?.role ?? "viewer";

  useEffect(() => {
    if (!queueId) return;
    const query = role !== "viewer" ? `?role=${encodeURIComponent(role)}` : "";
    const source = new EventSource(`${API_URL}/api/streams/queues/${queueId}${query}`);
    source.onopen = () => {
      setConnected(true);
      callback.current(null);
    };
    source.onerror = () => setConnected(false);
    source.addEventListener("queue", (event) => callback.current(JSON.parse((event as MessageEvent).data)));
    source.addEventListener("viewers", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { viewers: number };
        viewersCallback.current?.(data.viewers);
      } catch {
        // Ignore malformed payloads.
      }
    });
    source.addEventListener("stats", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as QueueStatsUpdate;
        statsCallback.current?.(data);
      } catch {
        // Ignore malformed payloads.
      }
    });
    const refresh = () => document.visibilityState === "visible" && callback.current(null);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      source.close();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [queueId, role]);

  return connected;
}
