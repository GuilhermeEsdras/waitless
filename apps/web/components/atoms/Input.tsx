import type { ComponentProps } from "react";

/** One line of text. It always needs a label: wrap it in `Field`, or pass `aria-label`. */
export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={className ? `field ${className}` : "field"} {...props} />;
}
