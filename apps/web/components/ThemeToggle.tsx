"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { setThemePref, useTheme } from "@/lib/theme";

/** Sun that turns into a moon. The icon follows data-theme in CSS, so it never flashes. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const t = useTranslations("common");
  const { theme } = useTheme();
  const mask = useId();
  return (
    <button
      type="button"
      className={`theme-toggle grid size-10 place-items-center rounded-full text-fg-muted transition-colors hover:text-fg ${className}`}
      aria-label={t("themeToggle")}
      aria-pressed={theme === undefined ? undefined : theme === "dark"}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        setThemePref(theme === "dark" ? "light" : "dark", { x: box.left + box.width / 2, y: box.top + box.height / 2 });
      }}
    >
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
        <mask id={mask}>
          <rect width="24" height="24" fill="white" />
          <circle className="theme-bite" cx="24" cy="4" r="7" fill="black" />
        </mask>
        <circle className="theme-core" cx="12" cy="12" r="5" fill="currentColor" mask={`url(#${mask})`} />
        <g className="theme-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="12" y1="2.5" x2="12" y2="4.5" transform={`rotate(${a} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  );
}
