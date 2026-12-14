import type { ReactNode } from "react";
import { PeopleDots } from "@/components/atoms/PeopleDots";
import type { QueueStatus } from "@/lib/api";

const STATUS_DOT: Record<QueueStatus, string> = {
  OPEN: "live-dot text-accent",
  PAUSED: "size-2 rounded-[2px] bg-fg-muted",
  CLOSED: "size-2 rounded-full shadow-[inset_0_0_0_1.5px_var(--fg-muted)]",
};

/** A queue drawn as a ticket: its letter and the people waiting on the stub, everything else on the paper. */
export function QueueTicket({
  letter,
  status,
  waiting,
  children,
}: {
  letter: string;
  status: QueueStatus;
  waiting: number;
  children: ReactNode;
}) {
  return (
    <div className="queue-ticket" data-status={status}>
      <div className="queue-ticket-paper">
        <div className="queue-ticket-stub" aria-hidden>
          <span className="font-display text-[2.75rem] leading-none font-bold md:text-6xl">{letter}</span>
          <PeopleDots count={waiting} max={6} className="people-dots-stub" />
        </div>
        <div className="grid min-w-0 gap-5 p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

/** Open, paused or closed, told by shape and word, not by color alone. */
export function QueueStatusTag({ status, label }: { status: QueueStatus; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium ${status === "OPEN" ? "text-fg" : "text-fg-muted"}`}
    >
      <span className={STATUS_DOT[status]} aria-hidden />
      {label}
    </span>
  );
}
