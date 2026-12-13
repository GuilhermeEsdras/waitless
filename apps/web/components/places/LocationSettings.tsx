"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Spinner } from "@/components/Spinner";
import { type Location, places } from "@/lib/api";

const LANGUAGES = ["en", "pt-BR"] as const;

/** Inline settings disclosure for a location: rename, poster language, and midnight reset time zone. */
export function LocationSettings({
  location,
  csrfToken,
  onSaved,
}: {
  location: Location;
  csrfToken: string;
  onSaved: () => Promise<void> | void;
}) {
  const t = useTranslations("places");
  const [name, setName] = useState(location.name);
  const [language, setLanguage] = useState(location.language);
  const [timeZone, setTimeZone] = useState(location.timeZone);
  const [zones, setZones] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    setName(location.name);
    setLanguage(location.language);
    setTimeZone(location.timeZone);
  }, [location.name, location.language, location.timeZone]);

  useEffect(() => {
    setZones(typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []);
  }, []);

  const dirty =
    name.trim() !== location.name || language !== location.language || timeZone.trim() !== location.timeZone;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    setError(undefined);
    try {
      await places.updateLocation(csrfToken, location.id, {
        name: name.trim(),
        language,
        timeZone: timeZone.trim(),
      });
      setSaved(true);
      await onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="group mt-2 text-sm">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 font-medium text-fg-muted hover:text-fg [&::-webkit-details-marker]:hidden">
        <span>{t("locationSettings")}</span>
        <span className="text-xs opacity-75">
          ({t(`language${location.language}`)} · {location.timeZone.replace(/_/g, " ")})
        </span>
      </summary>
      <form
        onSubmit={submit}
        className="mt-3 grid max-w-xl gap-4 rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]"
      >
        <label className="grid gap-1.5">
          <span className="font-medium text-fg">{t("locationName")}</span>
          <input
            className="field min-h-11"
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="font-medium text-fg">{t("language")}</span>
            <select className="field min-h-11" value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((tag) => (
                <option key={tag} value={tag}>
                  {t(`language${tag}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="font-medium text-fg">{t("timeZone")}</span>
            <input
              className="field min-h-11"
              list={`tz-${location.id}`}
              required
              maxLength={64}
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
            />
            <datalist id={`tz-${location.id}`}>
              {zones.map((zone) => (
                <option key={zone} value={zone} />
              ))}
            </datalist>
          </label>
        </div>
        <ErrorNote error={error} />
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-quiet min-h-11" disabled={busy || !dirty} aria-busy={busy}>
            {busy && <Spinner className="size-3.5" />}
            {busy ? t("saving") : t("save")}
          </button>
          {saved && (
            <span role="status" className="text-xs font-medium text-fg-muted">
              {t("saved")}
            </span>
          )}
        </div>
      </form>
    </details>
  );
}
