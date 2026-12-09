"use client";

import { useEffect, useRef } from "react";

/**
 * Mounts the 3D background (scene.ts) once the page is idle. Skipped with reduced motion, with
 * Save-Data and without WebGL 2; the CSS aurora stays as the background in those cases.
 */
export function LandingScene() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return;
    probe.getExtension("WEBGL_lose_context")?.loseContext();

    const root = document.documentElement;
    const small = window.innerWidth < 768;
    const lowPower = small || (navigator.hardwareConcurrency ?? 8) <= 4;
    let handle: { dispose(): void } | undefined;
    let cancelled = false;

    const start = () =>
      import("./scene").then(({ startScene }) => {
        if (cancelled) return;
        handle = startScene({
          canvas,
          count: small ? 1100 : lowPower ? 1600 : 2600,
          hero: document.getElementById("top"),
          quiet: document.querySelector<HTMLElement>("[data-scene-quiet]"),
          finale: document.getElementById("start"),
          lowPower,
        });
        root.dataset.scene = "on";
      });
    // Safari has no requestIdleCallback; a short timeout after load does the same job there.
    const idle = typeof requestIdleCallback === "function" ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 1200);

    return () => {
      cancelled = true;
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle as number);
      else clearTimeout(idle);
      handle?.dispose();
      delete root.dataset.scene;
    };
  }, []);

  return <canvas ref={ref} className="landing-scene" aria-hidden />;
}
