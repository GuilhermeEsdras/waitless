import type { ComponentProps, ReactNode } from "react";
import { Spinner } from "./Spinner";

/** A 44 px target around one icon. `label` is what screen readers say; add a `Tooltip` for everyone else. */
export function IconButton({
  label,
  danger,
  busy,
  className,
  children,
  ...props
}: Omit<ComponentProps<"button">, "type" | "aria-label"> & {
  label: string;
  /** Turns red on hover, for actions that remove something. */
  danger?: boolean;
  busy?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={className ? `icon-btn ${className}` : "icon-btn"}
      data-danger={danger || undefined}
      aria-label={label}
      aria-busy={busy}
      {...props}
    >
      {busy ? <Spinner className="size-4" /> : children}
    </button>
  );
}
