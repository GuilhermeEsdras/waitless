"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { LazyMotion, MotionConfig } from "motion/react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { CheckIcon, WarningCircleIcon } from "@/components/atoms/icons";
import { ConfirmProvider } from "@/components/molecules/Confirm";
import { useTheme } from "@/lib/theme";

const motionFeatures = () => import("@/components/molecules/motionFeatures").then((m) => m.default);

/** Confirmations, tooltips and list motion for everything inside. */
export function StaffProviders({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={motionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <Tooltip.Provider delay={400}>
          <ConfirmProvider>{children}</ConfirmProvider>
        </Tooltip.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

/**
 * What the signed-in screens and the console share: confirmations, toasts, tooltips and list
 * motion. Customer pages never load any of it, which is what keeps them small.
 */
export function StaffShell({ children }: { children: ReactNode }) {
  const t = useTranslations("ui");
  const { theme } = useTheme();
  return (
    <StaffProviders>
      {children}
      <Toaster
        theme={theme ?? "system"}
        position="bottom-right"
        containerAriaLabel={t("notifications")}
        icons={{ success: <CheckIcon size={20} />, error: <WarningCircleIcon size={20} /> }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              "flex w-full items-center gap-3 rounded-[16px] bg-fg px-4 py-3.5 text-[0.9375rem] font-medium text-bg shadow-[0_24px_56px_-20px_rgb(14_21_37/0.5)]",
            title: "[overflow-wrap:anywhere]",
            icon: "shrink-0",
          },
        }}
      />
    </StaffProviders>
  );
}
