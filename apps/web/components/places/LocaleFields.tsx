"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Combobox } from "@/components/ui/Combobox";
import { Select } from "@/components/ui/Select";

const LANGUAGES = ["en", "pt-BR"] as const;
const spaced = (zone: string) => zone.replace(/_/g, " ");

/** The language printed on posters and the time zone in which the day starts over. */
export function LocaleFields({
  language,
  timeZone,
  onLanguage,
  onTimeZone,
}: {
  language: string;
  timeZone: string;
  onLanguage: (language: string) => void;
  onTimeZone: (timeZone: string) => void;
}) {
  const t = useTranslations("places");
  // Browsers without the full list still offer the zone already in use.
  const zones = useMemo(() => {
    const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    return timeZone && !all.includes(timeZone) ? [timeZone, ...all] : all;
  }, [timeZone]);

  return (
    <>
      <Select
        label={t("language")}
        value={language}
        options={LANGUAGES.map((tag) => ({ value: tag as string, label: t(`language${tag}`) }))}
        onChange={onLanguage}
      />
      <Combobox label={t("timeZone")} value={timeZone} options={zones} format={spaced} onChange={onTimeZone} />
    </>
  );
}
