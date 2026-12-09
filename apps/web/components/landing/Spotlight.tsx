"use client";

import { useEffect, useRef } from "react";

/** A soft cobalt light that follows the pointer inside its parent section. Fine pointers only. */
export function Spotlight() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    const host = node?.parentElement;
    if (!node || !host || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = host.getBoundingClientRect();
        node.style.setProperty("--mx", `${event.clientX - box.left}px`);
        node.style.setProperty("--my", `${event.clientY - box.top}px`);
      });
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      host.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={ref} className="spotlight pointer-events-none absolute inset-0 -z-10" aria-hidden />;
}
