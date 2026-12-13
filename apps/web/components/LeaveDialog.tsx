"use client";

import { useTranslations } from "next-intl";
import { useRef } from "react";
import { Spinner } from "./Spinner";

/**
 * Leaving the line gives up the place, so it asks first. The browser's own dialog does the work:
 * this page has to open fast on a weak signal, so it loads no dialog library.
 */
export function LeaveDialog({ busy, disabled, onLeave }: { busy: boolean; disabled?: boolean; onLeave: () => void }) {
  const t = useTranslations("ticket");
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="btn btn-quiet mt-6 w-full"
        disabled={busy || disabled}
        aria-busy={busy}
        onClick={() => dialog.current?.showModal()}
      >
        {busy && <Spinner className="size-4" />}
        {busy ? t("leaving") : t("leave")}
      </button>
      <dialog ref={dialog} className="native-dialog" aria-labelledby="leave-title" aria-describedby="leave-body">
        <h2 id="leave-title" className="text-xl font-semibold tracking-[-0.02em]">
          {t("leaveTitle")}
        </h2>
        <p id="leave-body" className="mt-2 text-fg-muted">
          {t("leaveBody")}
        </p>
        <form method="dialog" className="mt-6 grid gap-2">
          <button className="btn btn-quiet">{t("stay")}</button>
          <button className="btn btn-danger" onClick={onLeave}>
            {t("leave")}
          </button>
        </form>
      </dialog>
    </>
  );
}
