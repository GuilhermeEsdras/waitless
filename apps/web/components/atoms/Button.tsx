import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Spinner } from "./Spinner";

/** `primary` is cobalt and means "act now": one per screen. `ink` only sits on dark surfaces. */
export type ButtonVariant = "primary" | "quiet" | "danger" | "ink";
/** `xs` is for dense admin tables only: everything a customer or staff member taps is 44 px or more. */
export type ButtonSize = "lg" | "md" | "sm" | "xs";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  quiet: "btn-quiet",
  danger: "btn-danger",
  ink: "btn-ink",
};
const SIZE: Record<ButtonSize, string> = {
  lg: "min-h-14 text-lg",
  md: "",
  sm: "min-h-11",
  xs: "min-h-9 px-3 text-xs",
};

type Look = { variant?: ButtonVariant; size?: ButtonSize; className?: string };

/** The classes alone, for the rare element that is neither a button nor an internal link. */
export const buttonClass = ({ variant = "primary", size = "md", className }: Look = {}) =>
  ["btn", VARIANT[variant], SIZE[size], className].filter(Boolean).join(" ");

export type ButtonProps = ComponentProps<"button"> &
  Look & {
    /** Shows a spinner in place of the icon and blocks the button until the work is done. */
    busy?: boolean;
    icon?: ReactNode;
  };

/** A button says what happens when it is pressed. It never submits a form unless `type="submit"`. */
export function Button({
  variant,
  size,
  busy,
  icon,
  className,
  disabled,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, className })}
      disabled={disabled || busy}
      aria-busy={busy}
      {...props}
    >
      {busy ? <Spinner className={size === "xs" || size === "sm" ? "size-3.5" : "size-4"} /> : icon}
      {children}
    </button>
  );
}

/** A link that looks like a button, for going somewhere instead of doing something. */
export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Look) {
  return <Link className={buttonClass({ variant, size, className })} {...props} />;
}
