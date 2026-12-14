"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { Button, buttonClass } from "@/components/atoms/Button";
import type { Question } from "./Confirm";

/** The dialog behind `useConfirm`. Cancel has the focus, and Escape answers no. */
export function ConfirmDialog({
  open,
  question,
  onReply,
}: {
  open: boolean;
  question?: Question;
  onReply: (yes: boolean) => void;
}) {
  const t = useTranslations("ui");
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && onReply(false)}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="scrim" />
        <AlertDialog.Viewport className="dialog-viewport">
          <AlertDialog.Popup className="dialog" initialFocus={cancel}>
            <AlertDialog.Title className="text-xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">
              {question?.title}
            </AlertDialog.Title>
            {question?.body && (
              <AlertDialog.Description className="mt-2 text-fg-muted">{question.body}</AlertDialog.Description>
            )}
            <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <AlertDialog.Close ref={cancel} className={buttonClass({ variant: "quiet" })}>
                {t("cancel")}
              </AlertDialog.Close>
              <Button variant={question?.danger ? "danger" : "primary"} onClick={() => onReply(true)}>
                {question?.action}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
