/** The Waitless mark: a W drawn as a line of people, the last one floating above it. */
export function Mark({
  className,
  label = "Waitless",
  animated,
}: {
  className?: string;
  label?: string;
  animated?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 96 96"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={`${animated ? "mark-draw" : ""} ${className ?? ""}`}
    >
      <path
        d="M12 24 L29 70 L48 36 L67 70 L75 49"
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="85" cy="20" r="9" fill="var(--accent)" />
    </svg>
  );
}

export function Wordmark({ className, animated }: { className?: string; animated?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <Mark className="size-7" label="" animated={animated} />
      <span className="text-xl font-semibold tracking-[-0.04em]">waitless</span>
    </span>
  );
}
