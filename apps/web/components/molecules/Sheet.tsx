"use client";

import { Drawer } from "@base-ui/react/drawer";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { XIcon } from "@/components/atoms/icons";
import { useMediaQuery } from "@/lib/useMediaQuery";

/**
 * Settings of one thing on the page, without leaving it. It slides in from the right on wide
 * screens and up from the bottom on phones, and follows the finger when swiped away.
 */
export function Sheet({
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
  const side = useMediaQuery("(min-width: 768px)") ? "right" : "bottom";
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection={side === "right" ? "right" : "down"}>
      <Drawer.Portal>
        <Drawer.Backdrop className="scrim sheet-scrim" />
        <Drawer.Viewport className="sheet-viewport">
          <Drawer.Popup className="sheet" data-side={side}>
            {side === "bottom" && (
              <span className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-hairline" aria-hidden />
            )}
            <div className="flex items-start justify-between gap-4 border-b border-hairline py-4 pr-3 pl-6">
              <div className="min-w-0 pt-1.5">
                <Drawer.Title className="text-xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">
                  {title}
                </Drawer.Title>
                {description && (
                  <Drawer.Description className="mt-0.5 text-sm text-fg-muted">{description}</Drawer.Description>
                )}
              </div>
              <Drawer.Close className="icon-btn" aria-label={t("close")}>
                <XIcon size={20} />
              </Drawer.Close>
            </div>
            <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
