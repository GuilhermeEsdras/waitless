"use client";

import { Select as Base } from "@base-ui/react/select";
import { CaretUpDownIcon, CheckIcon } from "@/components/atoms/icons";

export type Option<T extends string> = { value: T; label: string };

/** One choice from a short list. Arrow keys, typing to find and Escape come from Base UI. */
export function Select<T extends string>({
  label,
  hideLabel = false,
  value,
  options,
  onChange,
  disabled,
  className = "",
}: {
  label: string;
  /** The label is still read by screen readers. */
  hideLabel?: boolean;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Size and width of the control, for example "min-h-11 text-sm". */
  className?: string;
}) {
  return (
    <Base.Root
      items={options}
      value={value}
      disabled={disabled}
      onValueChange={(next) => next !== null && onChange(next)}
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
        <Base.Label className={hideLabel ? "sr-only" : "text-sm font-medium"}>{label}</Base.Label>
        <Base.Trigger
          className={`field flex items-center justify-between gap-2 text-left select-none data-disabled:opacity-55 data-popup-open:shadow-[inset_0_0_0_2px_var(--accent)] ${className}`}
        >
          <Base.Value className="truncate" />
          <Base.Icon className="shrink-0 text-fg-muted">
            <CaretUpDownIcon size={16} />
          </Base.Icon>
        </Base.Trigger>
      </div>
      <Base.Portal>
        <Base.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-70">
          <Base.Popup className="popup min-w-(--anchor-width)">
            <Base.List
              aria-label={label}
              className="max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain"
            >
              {options.map((option) => (
                <Base.Item key={option.value} value={option.value} className="popup-item justify-between">
                  <Base.ItemText>{option.label}</Base.ItemText>
                  <Base.ItemIndicator>
                    <CheckIcon size={16} />
                  </Base.ItemIndicator>
                </Base.Item>
              ))}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
