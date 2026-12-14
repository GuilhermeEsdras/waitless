"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/atoms/Input";

/** Where this device calls from: one of the registered desks, or any other typed by hand. */
export function DeskPicker({
  desks,
  value,
  onChange,
}: {
  desks: string[];
  value: string;
  onChange: (desk: string) => void;
}) {
  const t = useTranslations("console");
  return (
    <div className="mt-5 grid gap-3">
      {desks.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("desk")}>
          {desks.map((desk) => (
            <button
              key={desk}
              type="button"
              className="desk-chip"
              aria-pressed={value === desk}
              onClick={() => onChange(value === desk ? "" : desk)}
            >
              {desk}
            </button>
          ))}
        </div>
      )}
      <label className="flex items-center gap-3 text-sm">
        <span className="text-fg-muted">{t("desk")}</span>
        <Input
          className="min-h-11 max-w-56"
          maxLength={20}
          value={value}
          placeholder={desks.length > 0 ? t("deskCustom") : t("deskPlaceholder")}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
