"use client";

import { useEffect, useRef } from "react";

/**
 * Sticky header. It turns to glass once the page scrolls, steps out of the way while reading
 * down and comes back on the way up. One passive listener, no React state.
 */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    let last = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      header.dataset.scrolled = String(y > 8);
      // Hide only after a real move down, well past the top; any move up brings it back.
      if (Math.abs(y - last) > 6) {
        header.dataset.hidden = String(y > last && y > 480 && !header.contains(document.activeElement));
        last = y;
      }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header ref={ref} className="site-header no-print px-3 pt-3">
      {children}
    </header>
  );
}
