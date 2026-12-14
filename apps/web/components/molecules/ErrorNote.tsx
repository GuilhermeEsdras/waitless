"use client";

import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/api";

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const t = useTranslations();
  if (!error) return null;
  const code = error instanceof ApiError ? error.code : "UNKNOWN";
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-md bg-surface p-4 text-sm shadow-[inset_0_0_0_1px_var(--hairline)]"
    >
      <span className="text-danger">{t(`errors.${code}`)}</span>
      {onRetry && (
        <button type="button" className="font-semibold text-accent underline underline-offset-4" onClick={onRetry}>
          {t("common.retry")}
        </button>
      )}
    </div>
  );
}
