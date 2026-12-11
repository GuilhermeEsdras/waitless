"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Spinner } from "@/components/Spinner";
import { admin, type AdminDemoStatus } from "@/lib/api";

export function DemoControlCard({
  demo,
  csrf,
  onUpdated,
  onError,
  onNotice,
}: {
  demo: AdminDemoStatus;
  csrf: string;
  onUpdated: () => Promise<void>;
  onError: (err: unknown) => void;
  onNotice: (message: string) => void;
}) {
  const t = useTranslations("admin");
  const [busy, setBusy] = useState<"toggle" | "reset" | null>(null);

  async function toggleBot() {
    setBusy("toggle");
    try {
      if (demo.botRunning) {
        await admin.pauseDemo(csrf);
        onNotice(t("demoPausedNotice"));
      } else {
        await admin.resumeDemo(csrf);
        onNotice(t("demoResumedNotice"));
      }
      await onUpdated();
    } catch (e) {
      onError(e);
    } finally {
      setBusy(null);
    }
  }

  async function resetDemo() {
    if (!window.confirm(t("demoResetConfirm", { code: demo.code }))) return;
    setBusy("reset");
    try {
      await admin.resetDemo(csrf);
      onNotice(t("demoResetNotice", { code: demo.code }));
      await onUpdated();
    } catch (e) {
      onError(e);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section
      aria-labelledby="demo-control-title"
      className="mt-6 rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1px_var(--hairline)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-bg px-2 py-0.5 font-mono text-xs font-semibold shadow-[inset_0_0_0_1px_var(--hairline)]">
              {demo.code}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                demo.botRunning ? "bg-accent/10 text-accent" : "bg-hairline text-fg-muted"
              }`}
            >
              {demo.botRunning ? t("demoBotRunning") : t("demoBotPaused")}
            </span>
          </div>
          <h2 id="demo-control-title" className="mt-2 text-lg font-semibold tracking-[-0.02em]">
            {t("demoTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg-muted tabular-nums">
            {t("demoStats", {
              waiting: demo.waiting,
              total: demo.totalTickets,
              threshold: demo.autoResetThreshold,
            })}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-quiet min-h-10 px-4 text-xs"
            disabled={!demo.enabled || busy !== null}
            aria-busy={busy === "toggle"}
            onClick={toggleBot}
          >
            {busy === "toggle" && <Spinner className="size-3.5" />}
            {demo.botRunning ? t("demoPauseBot") : t("demoResumeBot")}
          </button>
          <button
            type="button"
            className="btn btn-primary min-h-10 px-4 text-xs"
            disabled={!demo.enabled || busy !== null}
            aria-busy={busy === "reset"}
            onClick={resetDemo}
          >
            {busy === "reset" && <Spinner className="size-3.5" />}
            {busy === "reset" ? t("demoResetting") : t("demoResetNow")}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3 border-t border-hairline pt-3 text-xs text-fg-muted">
        <Link href={`/console/${demo.code}`} className="underline underline-offset-4 hover:text-fg">
          {t("openConsole")}
        </Link>
        <Link href={`/join/${demo.code}`} className="underline underline-offset-4 hover:text-fg">
          {t("openJoin")}
        </Link>
        <Link href={`/display/${demo.code}`} className="underline underline-offset-4 hover:text-fg">
          {t("openDisplay")}
        </Link>
      </div>
    </section>
  );
}
