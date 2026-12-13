"use client";

import { AdminListSkeleton } from "@/components/Skeleton";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { admin, type AuditEventView } from "@/lib/api";

type AuditFilter = "all" | "queues" | "orgs" | "auth" | "admin";

export function AdminAuditTab({ onError }: { onError: (err: unknown) => void }) {
  const t = useTranslations("admin");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [filter, setFilter] = useState<AuditFilter>("all");
  const [items, setItems] = useState<AuditEventView[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await admin.audit(filter, 100));
    } catch (e) {
      onError(e);
    } finally {
      setLoading(false);
    }
  }, [filter, onError]);

  useEffect(() => {
    void load();
  }, [load]);

  const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <section className="mt-6 grid gap-4" aria-label={t("tabAudit")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-full bg-surface p-1 shadow-[inset_0_0_0_1px_var(--hairline)]">
          {(["all", "queues", "orgs", "auth", "admin"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
                filter === option ? "bg-fg text-bg" : "text-fg-muted hover:text-fg"
              }`}
            >
              {t(`auditFilter_${option}`)}
            </button>
          ))}
        </div>

        <button type="button" className="btn btn-quiet min-h-9 px-3 text-xs" onClick={() => load()}>
          {t("refresh")}
        </button>
      </div>

      {loading && items.length === 0 ? (
        <AdminListSkeleton label={tc("loading")} rows={6} actions={false} />
      ) : items.length === 0 ? (
        <p className="rounded-lg bg-surface p-6 text-sm text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
          {items.map((item) => (
            <li key={item.id} className="grid gap-1 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-bg px-2 py-0.5 font-mono text-xs font-semibold text-accent shadow-[inset_0_0_0_1px_var(--hairline)]">
                    {item.eventType}
                  </span>
                  {item.targetLabel && <span className="font-medium">{item.targetLabel}</span>}
                  {item.targetId && (
                    <span className="font-mono text-xs text-fg-muted">{item.targetId}</span>
                  )}
                </div>
                <time className="font-mono text-xs text-fg-muted tabular-nums">
                  {formatDateTime(item.createdAt)}
                </time>
              </div>
              <p className="text-xs text-fg-muted">
                <span>{item.actorEmail ?? "anonymous"}</span>
                <span> · {item.source}</span>
                {item.ipMasked && <span> · {item.ipMasked}</span>}
                {item.userAgent && <span> · {item.userAgent}</span>}
                {item.origin && <span> · {item.origin}</span>}
                {item.details && <span> · {item.details}</span>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
