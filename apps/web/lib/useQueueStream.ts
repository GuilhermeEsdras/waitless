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

/**
 * Opens the queue's SSE stream and calls `onUpdate` for each event. The caller refetches its snapshot
 * on every event and after every reconnect, so it stays correct after sleeps, network switches and deploys.
 */
export function useQueueStream(queueId: string | undefined, onUpdate: (update: QueueUpdate | null) => void) {
  const [connected, setConnected] = useState(false);
  const callback = useRef(onUpdate);
  callback.current = onUpdate;

  useEffect(() => {
    if (!queueId) return;
    const source = new EventSource(`${API_URL}/api/streams/queues/${queueId}`);
    source.onopen = () => {
      setConnected(true);
      callback.current(null);
    };
    source.onerror = () => setConnected(false);
    source.addEventListener("queue", (event) => callback.current(JSON.parse((event as MessageEvent).data)));
    const refresh = () => document.visibilityState === "visible" && callback.current(null);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      source.close();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [queueId]);

  return connected;
}
