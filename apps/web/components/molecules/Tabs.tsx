"use client";

import { Tabs as Base } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

export type Tab<T extends string> = { value: T; label: ReactNode };

/** Views of the same thing, one at a time. The marker slides to the tab you pick. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  defaultValue,
  onChange,
  listClassName = "",
  children,
}: {
  label: string;
  tabs: Tab<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  listClassName?: string;
  children: ReactNode;
}) {
  return (
    <Base.Root value={value} defaultValue={defaultValue} onValueChange={(next) => onChange?.(next as T)}>
      <div className="-mx-1 [scrollbar-width:none] overflow-x-auto px-1">
        <Base.List className={`tabs-list ${listClassName}`} aria-label={label}>
          {tabs.map((tab) => (
            <Base.Tab key={tab.value} value={tab.value} className="tab">
              {tab.label}
            </Base.Tab>
          ))}
          <Base.Indicator className="tab-indicator" />
        </Base.List>
      </div>
      {children}
    </Base.Root>
  );
}

export function TabPanel({ value, children, className }: { value: string; children: ReactNode; className?: string }) {
  return (
    <Base.Panel value={value} className={className}>
      {children}
    </Base.Panel>
  );
}
