"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorNote } from "@/components/ErrorNote";
import { Spinner } from "@/components/Spinner";
import { Sheet } from "@/components/ui/Sheet";
import { type Location, places } from "@/lib/api";
import { LocaleFields } from "./LocaleFields";

/** One location's name, poster language and the time zone in which its day starts over. */
export function LocationSettings({
  location,
  csrfToken,
  open,
  onOpenChange,
  onSaved,
}: {
  location: Location;
  csrfToken: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<unknown> | void;
}) {
  const t = useTranslations("places");
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t("locationSettings")} description={location.name}>
      <LocationForm
        location={location}
        csrfToken={csrfToken}
        onSaved={async () => {
          onOpenChange(false);
          await onSaved();
        }}
      />
    </Sheet>
  );
}

function LocationForm({
  location,
  csrfToken,
  onSaved,
}: {
  location: Location;
  csrfToken: string;
  onSaved: () => Promise<void>;
}) {
  const t = useTranslations("places");
  const [name, setName] = useState(location.name);
  const [language, setLanguage] = useState(location.language);
  const [timeZone, setTimeZone] = useState(location.timeZone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const dirty = name.trim() !== location.name || language !== location.language || timeZone !== location.timeZone;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await places.updateLocation(csrfToken, location.id, { name: name.trim(), language, timeZone });
      toast.success(t("locationSaved", { name: name.trim() }));
      await onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <label className="grid gap-1.5">
        <span className="text-sm font-medium">{t("locationName")}</span>
        <input className="field" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <LocaleFields language={language} timeZone={timeZone} onLanguage={setLanguage} onTimeZone={setTimeZone} />
      <ErrorNote error={error} />
      <button className="btn btn-primary" disabled={busy || !dirty || !name.trim()} aria-busy={busy}>
        {busy && <Spinner />}
        {busy ? t("saving") : t("save")}
      </button>
    </form>
  );
}
