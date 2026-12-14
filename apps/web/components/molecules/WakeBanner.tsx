"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { subscribeSlowApi } from "@/lib/api";

/** Displays a subtle floating status pill while any API request waits through a server cold wake. */
export function WakeBanner() {
  const t = useTranslations("common");
  const [slow, setSlow] = useState(false);

  useEffect(() => subscribeSlowApi(setSlow), []);

  if (!slow) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-full bg-surface/95 px-4 py-2 text-xs font-medium text-fg shadow-[var(--shadow-ticket),inset_0_0_0_1px_var(--hairline)] backdrop-blur-md"
    >
      <span className="size-2 shrink-0 animate-pulse rounded-full bg-amber-500" aria-hidden />
      <span>{t("wakingServer")}</span>
      <Link href="/status" className="shrink-0 text-accent underline underline-offset-4">
        {t("statusLink")}
      </Link>
    </div>
  );
}
