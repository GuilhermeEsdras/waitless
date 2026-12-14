"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

const listeners = new Set<() => void>();

/** Signals the global top progress bar when triggering imperative `router.push` navigations. */
export function startNavigationProgress() {
  for (const notify of listeners) notify();
}

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);

  const debounceRef = useRef<number | null>(null);
  const stepRef = useRef<number | null>(null);
  const finishRef = useRef<number | null>(null);
  const safetyRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    if (stepRef.current !== null) window.clearTimeout(stepRef.current);
    if (finishRef.current !== null) window.clearTimeout(finishRef.current);
    if (safetyRef.current !== null) window.clearTimeout(safetyRef.current);
    debounceRef.current = null;
    stepRef.current = null;
    finishRef.current = null;
    safetyRef.current = null;
  };

  const begin = () => {
    clearTimers();
    debounceRef.current = window.setTimeout(() => {
      setActive(true);
      setProgress(0.18);
      stepRef.current = window.setTimeout(() => setProgress(0.55), 180);
      finishRef.current = window.setTimeout(() => setProgress(0.84), 600);
      safetyRef.current = window.setTimeout(() => {
        setActive(false);
        setProgress(0);
      }, 10_000);
    }, 80);
  };

  useEffect(() => {
    listeners.add(begin);

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as Element | null)?.closest?.("a");
      if (!anchor) return;
      if (anchor.hasAttribute("download") || anchor.getAttribute("target") === "_blank") return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;

      let target: URL;
      try {
        target = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (target.origin !== window.location.origin) return;
      if (`${target.pathname}${target.search}` === `${window.location.pathname}${window.location.search}`) return;
      begin();
    };

    const onPopState = () => begin();

    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);
    return () => {
      listeners.delete(begin);
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
      clearTimers();
    };
  }, []);

  useEffect(() => {
    clearTimers();
    if (!active) return;
    setProgress(1);
    const hideTimer = window.setTimeout(() => {
      setActive(false);
      setProgress(0);
    }, 220);
    return () => window.clearTimeout(hideTimer);
    // Only arriving at a new route finishes the bar.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  return (
    <div className="nav-progress" data-active={active} aria-hidden="true">
      <div className="nav-progress-bar" style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

/** Global top progress bar shown during slower client route transitions. */
export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}
