"use client";

import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect, useRef } from "react";
import { analytics } from "@/lib/api";

function normalizeClientPath(pathname: string): string | null {
  if (!pathname) return null;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  if (pathname.startsWith("/t/")) return "/t/:token";
  if (pathname.startsWith("/join/")) return "/join/:code";
  if (pathname.startsWith("/console/")) return "/console/:code";
  if (pathname.startsWith("/display/")) return "/display/:code";
  if (pathname.startsWith("/poster/")) return "/poster/:code";
  return pathname;
}

/** Sends one cookie-free page visit beacon per route transition for superadmin traffic metrics. */
export function PageVisitTracker() {
  const pathname = usePathname();
  const locale = useLocale();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    const normalized = normalizeClientPath(pathname);
    if (!normalized || lastTracked.current === normalized) return;
    lastTracked.current = normalized;
    analytics.visit(normalized, locale);
  }, [pathname, locale]);

  return null;
}
