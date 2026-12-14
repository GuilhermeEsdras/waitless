import NumberFlow from "@number-flow/react";

export type TicketState = "waiting" | "called" | "served" | "noShow" | "cancelled";

/** The signature object. One component for the phone, the board and the landing page. */
export function Ticket({
  number,
  state,
  top,
  bottom,
  ahead,
  size = "md",
  className,
}: {
  number: string;
  state: TicketState;
  top?: React.ReactNode;
  bottom?: React.ReactNode;
  ahead?: number;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <div
      className={`ticket w-full ${className ?? ""}`}
      data-state={state}
      style={{ "--perf": size === "lg" ? "66%" : "64%" } as React.CSSProperties}
    >
      {/* "You're up": a flash of light spreads from the number. Keyed so it plays on every call. */}
      {state === "called" && <span key={number} className="ticket-flash" aria-hidden />}
      <div className="relative px-7 pt-6 pb-6">
        {/* A closed ticket is already muted; fading it more would drop below the contrast floor. */}
        <div className={`text-sm font-medium ${state === "waiting" || state === "called" ? "opacity-80" : ""}`}>
          {top}
        </div>
        <div
          key={number}
          className={`ticket-number pop-in mt-3 ${size === "lg" ? "text-[clamp(6rem,30vw,12rem)]" : "text-[clamp(5rem,24vw,9rem)]"}`}
          aria-live="polite"
        >
          {number}
        </div>
      </div>
      <div className="ticket-perf" />
      <div className="relative flex min-h-20 items-center px-7 py-5 text-lg font-medium">
        {ahead !== undefined && (
          <span className="mr-2 font-display text-4xl font-bold tabular-nums">
            <NumberFlow value={ahead} />
          </span>
        )}
        {bottom}
      </div>
    </div>
  );
}
