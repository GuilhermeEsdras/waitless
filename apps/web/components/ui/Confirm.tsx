"use client";

import dynamic from "next/dynamic";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef, useState } from "react";

// It only shows after a click, so it loads once the page is usable.
const ConfirmDialog = dynamic(() => import("./ConfirmDialog").then((m) => m.ConfirmDialog), { ssr: false });

export type Question = {
  title: string;
  body?: string;
  /** The verb on the button that goes ahead, for example "Archive". */
  action: string;
  /** Red for what cannot be undone. */
  danger?: boolean;
};

const ConfirmContext = createContext<((question: Question) => Promise<boolean>) | null>(null);

/** Asks before something that cannot be undone: `if (await confirm({ title, action })) …`. */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm needs a ConfirmProvider above it");
  return confirm;
}

/** One confirmation dialog for the whole page. Cancel has the focus, and Escape answers no. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // The last question stays while the dialog fades out, so its text does not vanish first.
  const [question, setQuestion] = useState<Question>();
  const answer = useRef<(yes: boolean) => void>(undefined);

  const reply = useCallback((yes: boolean) => {
    answer.current?.(yes);
    answer.current = undefined;
    setOpen(false);
  }, []);
  const confirm = useCallback((next: Question) => {
    answer.current?.(false);
    setQuestion(next);
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
    });
  }, []);

  return (
    <ConfirmContext value={useMemo(() => confirm, [confirm])}>
      {children}
      <ConfirmDialog open={open} question={question} onReply={reply} />
    </ConfirmContext>
  );
}
