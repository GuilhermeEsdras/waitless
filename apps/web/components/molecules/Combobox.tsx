"use client";

import { Combobox as Base } from "@base-ui/react/combobox";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { CaretUpDownIcon, CheckIcon } from "@/components/atoms/icons";

const asIs = (option: string) => option;

/** One choice from a long list, found by typing. */
export function Combobox({
  label,
  value,
  options,
  format = asIs,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  options: string[];
  /** How an option reads on screen; typing matches this text. */
  format?: (option: string) => string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const t = useTranslations("ui");
  const id = useId();
  return (
    <Base.Root
      items={options}
      value={value || null}
      itemToStringLabel={format}
      onValueChange={(next: string | null) => next && onChange(next)}
      limit={60}
    >
      <div className="grid min-w-0 gap-1.5">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <Base.InputGroup className="relative">
          <Base.Input id={id} className={`field pr-11 ${className}`} />
          <Base.Trigger
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-fg-muted"
            aria-label={t("showOptions")}
          >
            <CaretUpDownIcon size={16} />
          </Base.Trigger>
        </Base.InputGroup>
      </div>
      <Base.Portal>
        <Base.Positioner sideOffset={6} className="z-70">
          <Base.Popup className="popup w-(--anchor-width)">
            <Base.Empty>
              <p className="px-3.5 py-3 text-sm text-fg-muted">{t("noMatch")}</p>
            </Base.Empty>
            <Base.List
              aria-label={label}
              className="max-h-[min(18rem,var(--available-height))] overflow-y-auto overscroll-contain"
            >
              {(option: string) => (
                <Base.Item key={option} value={option} className="popup-item justify-between">
                  <span className="truncate">{format(option)}</span>
                  <Base.ItemIndicator>
                    <CheckIcon size={16} />
                  </Base.ItemIndicator>
                </Base.Item>
              )}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
