"use client";

import { useEffect, useRef } from "react";

/**
 * Runs `refresh` on a timer while the page is on screen, and once right away when the person comes
 * back to it. A hidden tab asks the API for nothing.
 */
export function useLiveRefresh(refresh: () => void, enabled: boolean, everyMs = 10_000) {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const start = () => {
      stop();
      timer = setInterval(() => latest.current(), everyMs);
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        latest.current();
        start();
      }
    };
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, everyMs]);
}
