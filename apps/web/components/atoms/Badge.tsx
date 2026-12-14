import type { ReactNode } from "react";

/** `accent` is live or done, `danger` needs attention, `neutral` is everything else, `solid` marks a role. */
export type BadgeTone = "accent" | "danger" | "neutral" | "muted" | "solid";

const TONE: Record<BadgeTone, string> = {
  accent: "bg-accent/10 text-accent",
  danger: "bg-danger/6 text-danger",
  neutral: "bg-hairline text-fg",
  muted: "bg-hairline text-fg-muted",
  solid: "bg-cobalt text-white",
};

/** One or two words about the thing beside it. The word carries the meaning; the color only helps. */
export function Badge({
  tone = "neutral",
  mono,
  className = "",
  children,
}: {
  tone?: BadgeTone;
  /** For codes such as a queue's letter. */
  mono?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${mono ? "font-mono" : ""} ${TONE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
