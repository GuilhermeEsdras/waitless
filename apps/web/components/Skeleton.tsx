"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Keeps an empty status region mounted so screen readers announce when loading starts, even on
 * repeated loads (by appending a non-breaking space), and clears it once data arrives.
 */
export function LoadingStatus({ loading, label }: { loading: boolean; label: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const last = useRef("");

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!loading) {
      node.textContent = "";
      return;
    }
    const timer = window.setTimeout(() => {
      const next = label === last.current ? `${label}\u00A0` : label;
      last.current = next;
      node.textContent = next;
    }, 80);
    return () => window.clearTimeout(timer);
  }, [loading, label]);

  return <p ref={ref} role="status" className="sr-only" />;
}

/**
 * Wraps a loading silhouette with `aria-busy="true"`, `aria-hidden="true"` and `inert`, while
 * keeping an accessible status announcement outside the hidden subtree.
 */
export function SkeletonArea({
  loading = true,
  label,
  dark = false,
  className = "",
  children,
}: {
  loading?: boolean;
  label: string;
  dark?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <LoadingStatus loading={loading} label={label} />
      <div
        className={`${dark ? "skeleton-dark" : "skeleton-region"} ${className}`}
        aria-busy={loading}
        aria-hidden="true"
        inert={loading ? true : undefined}
      >
        {children}
      </div>
    </>
  );
}

function StatBandSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-hairline shadow-[0_0_0_1px_var(--hairline)] sm:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="bg-surface p-4">
          <div className="sk h-4 w-20" />
          <div className="sk mt-1 h-9 w-14" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton for `/app`: the overview band, the queue cards, the week and the recent services beside them. */
export function PlacesSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="mt-6">
      <div className="grid gap-2">
        <div className="sk h-4 w-24" />
        <div className="sk h-10 w-72 max-w-full" />
        <div className="sk h-4 w-44" />
      </div>
      <div className="mt-6">
        <StatBandSkeleton />
      </div>
      <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid content-start gap-4">
          <div className="sk mb-6 h-8 w-32" />
          {[0, 1].map((i) => (
            <div key={i} className="grid gap-5 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-2">
                  <div className="sk h-6 w-40" />
                  <div className="sk h-4 w-64 max-w-full" />
                </div>
                <div className="sk h-8 w-6" />
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
                <div className="sk h-16 rounded-md" />
                <div className="sk h-16 rounded-md" />
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="sk sk-pill h-11 w-36" />
                <div className="sk sk-pill h-11 w-24" />
                <div className="sk sk-pill h-11 w-24" />
              </div>
            </div>
          ))}
        </div>
        <div className="grid content-start gap-5">
          <div className="rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
            <div className="sk h-6 w-32" />
            <div className="mt-9 flex items-end gap-2">
              {[40, 64, 52, 80, 34, 70, 96].map((height, i) => (
                <div key={i} className="sk flex-1" style={{ height }} />
              ))}
            </div>
          </div>
          <div className="divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                <div className="sk h-7 w-14" />
                <div className="grid flex-1 gap-1.5">
                  <div className="sk h-4 w-28" />
                  <div className="sk h-3 w-36 max-w-full" />
                </div>
                <div className="sk sk-pill h-6 w-16" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonArea>
  );
}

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

      <div className="grid gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="grid gap-4 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
            <div className="flex items-start justify-between gap-3">
              <div className="grid flex-1 gap-2">
                <div className="sk h-6 w-40" />
                <div className="sk h-4 w-64 max-w-full" />
              </div>
              <div className="sk h-8 w-8 rounded-md" />
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="sk sk-pill h-12 w-36" />
              <div className="sk sk-pill h-12 w-24" />
              <div className="sk sk-pill h-12 w-28" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonArea>
  );
}

/** Skeleton for `/app/team` while members and invites load. */
export function TeamSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="mt-6 grid gap-6">
      <div className="divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="grid gap-2">
              <div className="sk h-5 w-40" />
              <div className="sk h-3.5 w-52" />
            </div>
            <div className="sk h-11 w-28 rounded-[var(--radius-md)]" />
          </div>
        ))}
      </div>
    </SkeletonArea>
  );
}

/** Skeleton for `/console/[code]` matching the calling card, waiting list, and TV section. */
export function ConsoleSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="grid gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="sk h-9 w-48" />
        <div className="sk h-5 w-32" />
      </div>

      <div className="grid gap-4 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
        <div className="flex items-center justify-between">
          <div className="sk h-5 w-28" />
          <div className="sk h-4 w-36" />
        </div>
        <div className="sk h-24 w-44" />
        <div className="sk sk-pill h-20 w-full" />
        <div className="flex items-center gap-3">
          <div className="sk h-4 w-16" />
          <div className="sk h-10 w-44 rounded-[var(--radius-md)]" />
        </div>
      </div>

      <div className="grid gap-3">
        <div className="sk h-6 w-32" />
        <div className="divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="sk h-7 w-16" />
              <div className="sk h-4 max-w-36 flex-1" />
              <div className="sk h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonArea>
  );
}

/** Skeleton for `/join/[code]` matching queue title, waiting dots, and take-ticket form. */
export function JoinSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="mt-6 grid gap-5">
      <div className="sk h-4 w-24" />
      <div className="sk h-11 w-64 max-w-full" />
      <div className="sk h-6 w-48" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="sk h-3 w-3 rounded-full" />
        ))}
      </div>
      <div className="mt-4 grid gap-3">
        <div className="sk h-5 w-40" />
        <div className="sk h-[52px] w-full rounded-[var(--radius-md)]" />
        <div className="sk sk-pill mt-2 h-14 w-full" />
      </div>
    </SkeletonArea>
  );
}

/** Skeleton for `/t/[token]` preserving the notched ticket card geometry so nothing shifts. */
export function TicketSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="mt-4 grid gap-6">
      <div className="sk h-4 w-36" />
      <div className="ticket px-7 pt-6 pb-8">
        <div className="flex flex-col items-center gap-4">
          <div className="sk h-4 w-24" />
          <div className="sk h-28 w-48" />
        </div>
        <div className="ticket-perf my-6" />
        <div className="flex flex-col items-center gap-2">
          <div className="sk h-9 w-16" />
          <div className="sk h-4 w-32" />
        </div>
      </div>
      <div className="grid gap-3">
        <div className="sk h-4 w-full" />
        <div className="sk h-4 w-3/4" />
        <div className="sk sk-pill mt-3 h-12 w-full" />
      </div>
    </SkeletonArea>
  );
}

/** Skeleton for `/poster/[code]` matching the A4/Letter preview card. */
export function PosterSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="px-5 pb-16">
      <div className="mx-auto flex max-w-[210mm] flex-col gap-6 rounded-lg bg-surface p-10 shadow-[var(--shadow-ticket)]">
        <div className="flex items-start justify-between">
          <div className="sk h-6 w-44" />
          <div className="sk h-12 w-12 rounded-md" />
        </div>
        <div className="sk h-12 w-3/4" />
        <div className="mx-auto my-8 grid place-items-center gap-5">
          <div className="sk h-8 w-48" />
          <div className="sk h-64 w-64 rounded-xl" />
          <div className="sk h-6 w-44" />
          <div className="sk h-5 w-56" />
        </div>
        <div className="grid grid-cols-3 gap-6 border-t border-hairline pt-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid gap-2">
              <div className="sk h-7 w-7" />
              <div className="sk h-4 w-24" />
              <div className="sk h-3.5 w-full" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonArea>
  );
}

/** Skeleton for `/account`. */
export function AccountSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="mt-6 grid gap-4">
      <div className="sk h-6 w-40" />
      <div className="sk h-4 w-64 max-w-full" />
      <div className="mt-4 flex gap-3">
        <div className="sk sk-pill h-12 w-36" />
        <div className="sk sk-pill h-12 w-28" />
      </div>
    </SkeletonArea>
  );
}

/** Compact skeleton for `/invite` and `/signin/verify` token checks. */
export function CompactCardSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea
      label={label}
      className="mt-8 grid gap-4 rounded-lg bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]"
    >
      <div className="sk h-8 w-56 max-w-full" />
      <div className="sk h-4 w-full" />
      <div className="sk h-4 w-3/4" />
      <div className="sk sk-pill mt-2 h-12 w-full" />
    </SkeletonArea>
  );
}
