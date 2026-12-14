"use client";

import { useEffect, useRef, useState } from "react";

export type Section = { id: string; label: string };

/** Smooth in-page jumps without CSS scroll-behavior, which fights ScrollTrigger's pinning. */
export function scrollToSection(id: string) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  history.replaceState(null, "", `#${id}`);
}

/**
 * Landing sections in the header. The active one is drawn by a second copy of the list, clipped
 * to that item; moving the clip slides the highlight and swaps the text color in one motion.
 */
export function SectionNav({ sections, label }: { sections: Section[]; label: string }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string>();
  const [clip, setClip] = useState("inset(0 50% 0 50% round 999px)");

  useEffect(() => {
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        setActive(sections.find((s) => seen.get(s.id))?.id);
      },
      // A section is active while it crosses the middle of the screen.
      { rootMargin: "-45% 0px -54% 0px" },
    );
    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    const root = nav.current;
    const link = root?.querySelector<HTMLElement>(`a[data-id="${active}"]`);
    if (!root || !link) {
      setClip("inset(0 50% 0 50% round 999px)");
      return;
    }
    const left = link.offsetLeft;
    const right = root.offsetWidth - left - link.offsetWidth;
    setClip(`inset(0 ${right}px 0 ${left}px round 999px)`);
  }, [active]);

  const item = "block whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium";
  return (
    <nav ref={nav} aria-label={label} className="relative hidden lg:block">
      <ul className="flex">
        {sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              data-id={s.id}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(s.id);
              }}
              aria-current={active === s.id ? "location" : undefined}
              className={`${item} text-fg-muted transition-colors hover:text-fg`}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
      <ul
        aria-hidden
        className="section-nav-active pointer-events-none absolute inset-0 flex"
        style={{ clipPath: clip }}
      >
        {sections.map((s) => (
          <li key={s.id}>
            <span className={`${item} bg-fg text-bg`}>{s.label}</span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
