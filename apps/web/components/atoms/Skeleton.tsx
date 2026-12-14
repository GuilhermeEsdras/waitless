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
