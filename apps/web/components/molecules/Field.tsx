import type { ReactNode } from "react";

/** A control with its label above and an optional hint below. Tapping the label focuses the control. */
export function Field({
  label,
  hint,
  compact,
  className = "",
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  /** Smaller label, for panels and staff screens. Customer forms use the default. */
  compact?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`grid ${compact ? "gap-1.5" : "gap-2"} ${className}`}>
      <span className={compact ? "text-sm font-medium" : "font-medium"}>{label}</span>
      {children}
      {hint && <span className="text-sm text-fg-muted">{hint}</span>}
    </label>
  );
}
