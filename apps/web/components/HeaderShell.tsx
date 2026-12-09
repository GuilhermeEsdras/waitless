"use client";

import { useEffect, useRef } from "react";

/** Sticky header that turns to glass once the page scrolls. One passive listener, no re-renders. */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    const update = () => header.setAttribute("data-scrolled", String(window.scrollY > 8));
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
