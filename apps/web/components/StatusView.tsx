"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { BASE_PATH, SITE_ORIGIN } from "@/lib/seo";
import { SkeletonArea } from "./Skeleton";
import { Spinner } from "./Spinner";

type HealthProbe = {
  status: string;
  latencyMs: number;
  httpStatus: number;
};

type BoardProbe = {
  code: string;
  status: string;
  waiting: number;
  averageServiceSeconds?: number | null;
  latencyMs: number;
};

type StatusPayload = {
  status: "operational" | "waking" | "degraded" | "down";
  api: HealthProbe;
  liveness: HealthProbe;
  demo: BoardProbe;
  checkedAt: string;
  runtime: string;
};

const OVERALL_STYLES: Record<StatusPayload["status"], { dot: string; pill: string }> = {
  operational: {
    dot: "bg-emerald-500",
    pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.28)]",
  },
  waking: {
    dot: "bg-amber-500 animate-pulse",
    pill: "bg-amber-500/15 text-amber-800 dark:text-amber-300 shadow-[inset_0_0_0_1px_rgba(245,158,11,0.35)]",
  },
  degraded: {
    dot: "bg-amber-500",
    pill: "bg-amber-500/15 text-amber-800 dark:text-amber-300 shadow-[inset_0_0_0_1px_rgba(245,158,11,0.35)]",
  },
  down: {
    dot: "bg-red-500",
    pill: "bg-red-500/15 text-red-700 dark:text-red-300 shadow-[inset_0_0_0_1px_rgba(239,68,68,0.3)]",
  },
};

function StatusSkeleton({ label }: { label: string }) {
  return (
    <SkeletonArea label={label} className="mt-8 grid gap-6">
      <div className="grid gap-3 rounded-lg bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]">
        <div className="flex items-center justify-between gap-4">
          <div className="sk sk-pill h-8 w-44" />
          <div className="sk h-5 w-28" />
        </div>
        <div className="sk h-5 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="grid gap-3 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
            <div className="flex items-center justify-between gap-3">
              <div className="sk h-6 w-40" />
              <div className="sk sk-pill h-6 w-20" />
            </div>
            <div className="sk h-4 w-full" />
            <div className="sk h-4 w-36" />
          </div>
        ))}
      </div>
    </SkeletonArea>
  );
}

export function StatusView() {
  const t = useTranslations("status");
  const [data, setData] = useState<StatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [wakingSeconds, setWakingSeconds] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/status`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const payload = (await res.json()) as StatusPayload;
      setData(payload);
      setError(false);
      if (payload.status !== "waking") {
        setWakingSeconds(0);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const status = data?.status;

  useEffect(() => {
    const intervalMs = status === "waking" ? 5_000 : 30_000;
    const id = window.setInterval(() => {
      void load();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [load, status]);

  useEffect(() => {
    if (status !== "waking") return;
    const id = window.setInterval(() => {
      setWakingSeconds((s) => s + 1);
    }, 1_000);
    return () => window.clearInterval(id);
  }, [status]);

  const copyMarkdown = async (id: string, markdown: string) => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2_000);
    } catch {
      // Clipboard may be blocked in restricted contexts; fail quietly.
    }
  };

  if (loading && !data) {
    return <StatusSkeleton label={t("loading")} />;
  }

  const resolvedStatus = data?.status ?? "down";
  const style = OVERALL_STYLES[resolvedStatus];
  const publicBase = `${SITE_ORIGIN}${BASE_PATH}`;

  const badges = [
    {
      id: "api-status",
      title: t("badgeStatusTitle"),
      src: `${BASE_PATH}/api/badge/status`,
      markdown: `[![Waitless API Status](${publicBase}/api/badge/status)](${publicBase}/status)`,
    },
    {
      id: "demo-queue",
      title: t("badgeDemoTitle"),
      src: `${BASE_PATH}/api/badge/DEMO42`,
      markdown: `[![Demo Queue Live](${publicBase}/api/badge/DEMO42)](${publicBase}/join/DEMO42)`,
    },
  ];

  const paceSeconds = data?.demo.averageServiceSeconds;
  const demoSummary = data
    ? paceSeconds && paceSeconds > 0
      ? t("demoMetricsWithPace", {
          status: data.demo.status,
          waiting: data.demo.waiting,
          seconds: paceSeconds,
        })
      : t("demoMetrics", {
          status: data.demo.status,
          waiting: data.demo.waiting,
        })
    : "";

  return (
    <div className="mt-8 grid gap-6">
      <section className="grid gap-4 rounded-lg bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${style.pill}`}>
            <span className={`size-2.5 rounded-full ${style.dot}`} aria-hidden />
            {t(`overall.${resolvedStatus}.label`)}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {data && (
              <span className="font-mono text-xs text-fg-muted">
                {t("runtimeTag", { runtime: data.runtime.toUpperCase() })}
              </span>
            )}
            <button
              type="button"
              className="btn btn-quiet min-h-10 px-4 text-sm"
              onClick={() => void load(true)}
              disabled={refreshing}
              aria-busy={refreshing}
            >
              {refreshing && <Spinner className="size-3.5" />}
              {refreshing ? t("checking") : t("refresh")}
            </button>
          </div>
        </div>

        <p className="max-w-[65ch] text-base leading-relaxed text-fg-muted">
          {resolvedStatus === "waking"
            ? t("overall.waking.body", { seconds: wakingSeconds })
            : t(`overall.${resolvedStatus}.body`)}
        </p>

        {error && (
          <p className="text-sm text-amber-700 dark:text-amber-300" role="alert">
            {t("fetchError")}
          </p>
        )}

        {data?.checkedAt && (
          <p className="font-mono text-xs text-fg-muted">
            {t("lastChecked", { time: new Date(data.checkedAt).toLocaleTimeString() })}
          </p>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <article className="flex flex-col gap-2 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t("cards.api.title")}</h2>
            <span className="font-mono text-xs uppercase text-fg-muted">
              {data?.api.status ?? "DOWN"}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-fg-muted">{t("cards.api.body")}</p>
          <p className="mt-auto pt-2 font-mono text-xs text-fg-muted">
            {t("latency", { ms: data?.api.latencyMs ?? 0 })}
          </p>
        </article>

        <article className="flex flex-col gap-2 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t("cards.liveness.title")}</h2>
            <span className="font-mono text-xs uppercase text-fg-muted">
              {data?.liveness.status ?? "DOWN"}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-fg-muted">{t("cards.liveness.body")}</p>
          <p className="mt-auto pt-2 font-mono text-xs text-fg-muted">
            /actuator/health/liveness · {t("latency", { ms: data?.liveness.latencyMs ?? 0 })}
          </p>
        </article>

        <article className="flex flex-col gap-2 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t("cards.demo.title")}</h2>
            <span className="font-mono text-xs uppercase text-fg-muted">
              {data?.demo.status ?? "UNAVAILABLE"}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-fg-muted">{t("cards.demo.body")}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
            <span className="font-mono text-xs text-fg-muted">{demoSummary}</span>
            <Link href="/join/DEMO42" className="text-sm text-accent underline underline-offset-4">
              {t("cards.demo.cta")}
            </Link>
          </div>
        </article>

        <article className="flex flex-col gap-2 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t("cards.goEdge.title")}</h2>
            <span className="font-mono text-xs uppercase text-accent">route.go</span>
          </div>
          <p className="text-sm leading-relaxed text-fg-muted">{t("cards.goEdge.body")}</p>
          <p className="mt-auto pt-2 font-mono text-xs text-fg-muted">
            /waitless/api/status · /waitless/api/badge/[code]
          </p>
        </article>
      </div>

      <section className="grid gap-4 rounded-lg bg-surface p-6 shadow-[inset_0_0_0_1px_var(--hairline)]">
        <div>
          <h2 className="text-xl font-semibold">{t("badgesTitle")}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t("badgesLead")}</p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-bg p-4 shadow-[inset_0_0_0_1px_var(--hairline)]"
            >
              <div className="grid gap-2">
                <p className="text-sm font-medium">{badge.title}</p>
                {/* Plain img preserves exact vector crispness for SVG badges. */}
                <img src={badge.src} alt={badge.title} height={20} className="h-5 w-auto" />
              </div>
              <button
                type="button"
                className="btn btn-quiet min-h-10 px-4 text-xs"
                onClick={() => void copyMarkdown(badge.id, badge.markdown)}
              >
                {copiedId === badge.id ? t("copied") : t("copyMarkdown")}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
