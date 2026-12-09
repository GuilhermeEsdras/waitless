"use client";

import { useEffect } from "react";

/** Registers the Serwist PWA service worker under the `/waitless/` basePath scope. */
export function ServiceWorker() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/waitless/sw.js", { scope: "/waitless/" })
      .catch(() => undefined);
  }, []);

  return null;
}
