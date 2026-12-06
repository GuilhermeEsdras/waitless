/** The Waitless mark: a W drawn as a line of people, the last one floating above it. */
export function Mark({ className, label = "Waitless" }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 96 96" role="img" aria-label={label} className={className}>
      <path
        d="M12 24 L29 70 L48 36 L67 70 L75 49"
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

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <Mark className="size-7" label="" />
      <span className="text-xl font-semibold tracking-[-0.04em]">waitless</span>
    </span>
  );
}
