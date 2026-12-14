"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { XIcon } from "@/components/atoms/icons";

/** A short task on top of the page, such as naming a new queue. Focus goes to its first field. */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("ui");
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="scrim" />
        <Dialog.Viewport className="dialog-viewport">
          <Dialog.Popup className="dialog">
            <Dialog.Title className="pr-10 text-xl font-semibold tracking-[-0.02em]">{title}</Dialog.Title>
            {description && (
              <Dialog.Description className="mt-1.5 text-sm text-fg-muted">{description}</Dialog.Description>
            )}
            <div className="mt-5">{children}</div>
            <Dialog.Close className="icon-btn absolute top-3 right-3" aria-label={t("close")}>
              <XIcon size={20} />
            </Dialog.Close>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
