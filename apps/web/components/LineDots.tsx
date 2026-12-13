"use client";

import { useLayoutEffect, useRef } from "react";

const MAX = 9;

/**
 * The people ahead of you as dots, you last in cobalt. When someone ahead is served, the front dot
 * leaves and the line slides forward one step (WAAPI on transform and opacity, no layout work).
 */
export function LineDots({ ahead, label }: { ahead: number; label: string }) {
  const list = useRef<HTMLOListElement>(null);
  const previous = useRef(ahead);
  const shown = Math.min(ahead, MAX);

  useLayoutEffect(() => {
    const node = list.current;
    const moved = previous.current - ahead;
    previous.current = ahead;
    if (!node || moved <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const step = 20 * Math.min(moved, MAX);
    node.animate([{ transform: `translateX(${step}px)` }, { transform: "none" }], {
      duration: 520,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
    });
    // The leaving dot lives outside the React-managed list, so React never sees it.
    const ghost = document.createElement("span");
    ghost.className = "line-dot-ghost";
    node.parentElement!.append(ghost);
    ghost
      .animate(
        [
          { transform: "none", opacity: 1 },
          { transform: "translateX(-24px) scale(0.4)", opacity: 0 },
        ],
        { duration: 480, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
      )
      .finished.finally(() => ghost.remove());
  }, [ahead]);

  return (
    <div className="relative">
      <ol ref={list} className="line-dots h-4" aria-label={label}>
        {ahead > MAX && (
          <li className="!w-auto !bg-transparent font-mono text-xs leading-4 text-fg-muted">+{ahead - MAX}</li>
        )}
        {Array.from({ length: shown }, (_, i) => (
          <li key={i} />
        ))}
        <li data-me />
      </ol>
    </div>
  );
}
