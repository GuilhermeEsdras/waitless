"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import type { ComponentProps, ReactNode } from "react";

const ease = [0.23, 1, 0.32, 1] as const;

/**
 * A list whose rows leave and close the gap instead of blinking away. Nothing moves on the first
 * paint, and StaffShell turns the movement off for people who asked for less motion.
 */
export function AnimatedList({ children, ...props }: { children: ReactNode } & ComponentProps<"ul">) {
  return (
    <ul {...props}>
      <AnimatePresence initial={false} mode="popLayout">
        {children}
      </AnimatePresence>
    </ul>
  );
}

/** One row of an AnimatedList. Give it a key that belongs to the thing it shows, never an index. */
export function AnimatedItem(props: ComponentProps<typeof m.li>) {
  return (
    <m.li
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 24, transition: { duration: 0.16, ease } }}
      transition={{ duration: 0.22, ease }}
      {...props}
    />
  );
}
