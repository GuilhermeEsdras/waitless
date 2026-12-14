"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { useConfirm } from "@/components/molecules/Confirm";
import { admin, type AdminDemoStatus } from "@/lib/api";

export function DemoControlCard({
  demo,
  csrf,
  onUpdated,
  onError,
}: {
  demo: AdminDemoStatus;
  csrf: string;
  onUpdated: () => Promise<void>;
  onError: (err: unknown) => void;
}) {
  const t = useTranslations("admin");
  const confirm = useConfirm();
  const [busy, setBusy] = useState<"toggle" | "reset" | null>(null);

  async function toggleBot() {
    setBusy("toggle");
    try {
      if (demo.botRunning) {
        await admin.pauseDemo(csrf);
        toast.success(t("demoPausedNotice"));
      } else {
        await admin.resumeDemo(csrf);
        toast.success(t("demoResumedNotice"));
      }
      await onUpdated();
    } catch (e) {
      onError(e);
    } finally {
      setBusy(null);
    }
  }

  async function resetDemo() {
    if (
      !(await confirm({
        title: t("demoResetTitle", { code: demo.code }),
        body: t("demoResetBody"),
        action: t("demoResetNow"),
        danger: true,
      }))
    )
      return;
    setBusy("reset");
    try {
      await admin.resetDemo(csrf);
      toast.success(t("demoResetNotice", { code: demo.code }));
      await onUpdated();
    } catch (e) {
      onError(e);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="demo-control-title" className="panel mt-6 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-bg px-2 py-0.5 font-mono text-xs font-semibold shadow-[inset_0_0_0_1px_var(--hairline)]">
              {demo.code}
            </span>
            <Badge tone={demo.botRunning ? "accent" : "muted"}>
              {demo.botRunning ? t("demoBotRunning") : t("demoBotPaused")}
            </Badge>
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
          <Button
            variant="quiet"
            className="min-h-10 px-4 text-xs"
            disabled={!demo.enabled || busy !== null}
            busy={busy === "toggle"}
            onClick={toggleBot}
          >
            {demo.botRunning ? t("demoPauseBot") : t("demoResumeBot")}
          </Button>
          <Button
            className="min-h-10 px-4 text-xs"
            disabled={!demo.enabled || busy !== null}
            busy={busy === "reset"}
            onClick={resetDemo}
          >
            {busy === "reset" ? t("demoResetting") : t("demoResetNow")}
          </Button>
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
