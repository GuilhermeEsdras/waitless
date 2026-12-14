"use client";

import { useSyncExternalStore } from "react";

import { THEME_EVENT, THEME_KEY, type Theme, type ThemePref } from "./theme-script";

export type { ThemePref };

declare global {
  interface Window {
    __waitlessTheme?: () => void;
  }
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
};

/** The theme on screen and the visitor's choice; undefined while server rendering. */
export function useTheme() {
  const theme = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme as Theme,
    () => undefined,
  );
  const pref = useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset.themePref as ThemePref) ?? "system",
    () => undefined,
  );
  return { theme, pref };
}

// One circle at a time: a second press while it spreads changes the theme right away.
let spreading = false;

/**
 * Stores the choice and applies it. Where the browser supports view transitions, the new theme
 * spreads out in a circle from the control that was pressed.
 */
export function setThemePref(pref: ThemePref, origin?: { x: number; y: number }) {
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {}
  const root = document.documentElement;
  const before = root.dataset.theme;
  const apply = () => {
    window.__waitlessTheme?.();
    window.dispatchEvent(new Event(THEME_EVENT));
  };
  const after = pref === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : pref;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (before === after || calm || spreading || !document.startViewTransition) {
    apply();
    return;
  }
  const x = origin?.x ?? innerWidth / 2;
  const y = origin?.y ?? 0;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  spreading = true;
  const transition = document.startViewTransition(apply);
  transition.ready.then(
    () =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 620, easing: "cubic-bezier(0.77, 0, 0.175, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    // The browser skipped it, for example in a hidden tab: the theme changed all the same.
    () => undefined,
  );
  transition.finished.finally(() => (spreading = false));
}
