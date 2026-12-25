import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { fetch } from "expo/fetch";
import { api } from "./runtime";
import { readEvents } from "./stream.ts";

export function useForeground() {
  const [active, setActive] = useState(AppState.currentState !== "background");
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (s) => setActive(s === "active"));
    return () => subscription.remove();
  }, []);
  return active;
}

// Disconnect on background. REST polling remains available when a proxy buffers SSE.
export function useLive(queueId: string | undefined, refresh: () => void) {
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    setConnected(false);
    if (!queueId) return;
    const url = api.stream(queueId);
    let disposed = false;
    let request: AbortController;
    let timer: ReturnType<typeof setTimeout>;
    let delay = 2000;
    async function connect() {
      request = new AbortController();
      try {
        const response = await fetch(url, { headers: { Accept: "text/event-stream" }, signal: request.signal });
        if (
          disposed ||
          !response.ok ||
          !response.body ||
          !response.headers.get("content-type")?.includes("text/event-stream")
        )
          return;
        setConnected(true);
        refresh();
        await readEvents(response.body.getReader(), () => {
          delay = 2000;
          if (!disposed) refresh();
        });
      } catch {
        // Network switches and background transitions interrupt the stream.
      } finally {
        request.abort();
        if (!disposed) {
          setConnected(false);
          timer = setTimeout(connect, delay);
          delay = Math.min(delay * 2, 30000);
        }
      }
    }
    void connect();
    return () => {
      disposed = true;
      clearTimeout(timer);
      request.abort();
    };
  }, [queueId, refresh]);
  return connected;
}
