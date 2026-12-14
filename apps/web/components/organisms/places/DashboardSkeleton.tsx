"use client";

import { SkeletonArea } from "@/components/atoms/Skeleton";

export function StatBandSkeleton() {
  return (
    <div className="grid overflow-hidden rounded-lg bg-surface shadow-[0_0_0_1px_var(--hairline)] lg:grid-cols-[1.15fr_2fr]">
      <div className="bg-hairline px-6 py-5 lg:py-6">
        <div className="sk h-5 w-24" />
        <div className="sk mt-1 h-15 w-16" />
      </div>
      <div className="grid grid-cols-3 divide-x divide-hairline">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-h-28 flex-col justify-between gap-2 p-4 sm:p-6">
            <div className="sk h-4 w-20 max-w-full" />
            <div className="sk h-9 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function QueueTicketSkeleton() {
  return (
    <div className="queue-ticket" data-status="CLOSED">
      <div className="queue-ticket-paper">
        <div className="queue-ticket-stub">
          <div className="sk h-11 w-8 md:h-15" />
        </div>
        <div className="grid min-w-0 gap-5 p-4 sm:p-6">
          <div className="grid gap-2">
            <div className="sk h-7 w-40" />
            <div className="sk h-5 w-32" />
          </div>
          <div className="sk h-9 w-56 max-w-full" />
          <div className="sk h-17 w-full" />
          <div className="flex flex-wrap gap-2">
            <div className="sk sk-pill h-11 w-full sm:w-36" />
            <div className="sk sk-pill h-11 w-28" />
            <div className="sk sk-pill h-11 w-28" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Skeleton for the signed-in home and the admin overview: heading, overview band and queue cards. */
export function DashboardSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="mt-6 grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2.5">
          <div className="sk h-4 w-24" />
          <div className="sk h-9 w-56 max-w-full" />
          <div className="sk h-4 w-44" />
        </div>
        <div className="sk h-10 w-36 rounded-[var(--radius-md)]" />
      </div>

      <StatBandSkeleton />

      <div className="grid gap-5">
        <QueueTicketSkeleton />
        <QueueTicketSkeleton />
      </div>
    </SkeletonArea>
  );
}
