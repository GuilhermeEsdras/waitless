"use client";

import { SkeletonArea } from "@/components/atoms/Skeleton";

/** Skeleton for the admin lists: accounts, businesses, queues and the audit trail. */
export function AdminListSkeleton({
  label,
  rows = 4,
  actions = true,
}: {
  label: string;
  rows?: number;
  actions?: boolean;
}) {
  return (
    <SkeletonArea label={label} className="grid gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]"
        >
          <div className="grid flex-1 gap-2">
            <div className="sk h-5 w-52 max-w-full" />
            <div className="sk h-3.5 w-72 max-w-full" />
          </div>
          {actions && (
            <div className="flex gap-1.5">
              <div className="sk sk-pill h-9 w-20" />
              <div className="sk sk-pill h-9 w-24" />
            </div>
          )}
        </div>
      ))}
    </SkeletonArea>
  );
}

/** Skeleton for one business opened in the admin: its locations and people. */
export function AdminDetailSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="mt-4 grid gap-4 border-t border-hairline pt-4">
      <div className="sk h-4 w-28" />
      <div className="sk h-16 w-full rounded-md" />
      <div className="sk h-4 w-24" />
      <div className="sk h-16 w-full rounded-md" />
    </SkeletonArea>
  );
}
