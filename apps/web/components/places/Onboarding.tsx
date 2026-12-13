"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Spinner } from "@/components/Spinner";
import { places } from "@/lib/api";

const LANGUAGES = ["en", "pt-BR"] as const;

/** Business name and first queue, nothing else: language and time zone come from this browser. */
export function Onboarding({ csrfToken, onDone }: { csrfToken: string; onDone: (organizationId: string) => void }) {
  const t = useTranslations("places");
  const locale = useLocale();
  const [name, setName] = useState("");
  const [queueName, setQueueName] = useState("");
  const [language, setLanguage] = useState<string>(locale);
  const [timeZone, setTimeZone] = useState("");
  const [zones, setZones] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    setZones(typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []);
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const organization = await places.create(csrfToken, { name, timeZone: timeZone || undefined, language });
      // The organization exists now; if the queue fails, the dashboard's empty state offers it again.
      await places
        .createQueue(csrfToken, organization.locations[0].id, queueName.trim() || t("defaultQueueName"))
        .catch(() => undefined);
      onDone(organization.id);
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  return (
    <div className="stagger">
      <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]" style={{ "--i": 0 } as React.CSSProperties}>
        {t("setupTitle")}
      </h1>
      <p className="mt-3 text-fg-muted" style={{ "--i": 1 } as React.CSSProperties}>
        {t("setupLead")}
      </p>
      <form onSubmit={submit} className="mt-8 grid gap-5" style={{ "--i": 2 } as React.CSSProperties}>
        <label className="grid gap-2">
          <span className="font-medium">{t("businessName")}</span>
          <input
            className="field"
            required
            maxLength={60}
            autoComplete="organization"
            value={name}
            placeholder={t("businessPlaceholder")}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="grid gap-2">
          <span className="font-medium">{t("queueName")}</span>
          <input
            className="field"
            maxLength={60}
            value={queueName}
            placeholder={t("queuePlaceholder")}
            aria-describedby="queue-hint"
            onChange={(e) => setQueueName(e.target.value)}
          />
          <span id="queue-hint" className="text-sm text-fg-muted">
            {t("queueHint")}
          </span>
        </label>
        {editing ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2">
              <span className="font-medium">{t("language")}</span>
              <select className="field" value={language} onChange={(e) => setLanguage(e.target.value)}>
                {LANGUAGES.map((tag) => (
                  <option key={tag} value={tag}>
                    {t(`language${tag}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span className="font-medium">{t("timeZone")}</span>
              <input
                className="field"
                list="time-zones"
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
              />
              <datalist id="time-zones">
                {zones.map((zone) => (
                  <option key={zone} value={zone} />
                ))}
              </datalist>
            </label>
          </div>
        ) : (
          <p className="text-sm text-fg-muted">
            {t("settingsSummary", { language: t(`language${language}`), timeZone: timeZone.replace(/_/g, " ") })}{" "}
            <button
              type="button"
              className="font-semibold text-accent underline underline-offset-4"
              onClick={() => setEditing(true)}
            >
              {t("change")}
            </button>
          </p>
        )}
        <ErrorNote error={error} />
        <button className="btn btn-primary" disabled={busy} aria-busy={busy}>
          {busy && <Spinner />}
          {busy ? t("creating") : t("create")}{" "}
          {!busy && (
            <span className="arrow" aria-hidden>
              →
            </span>
          )}
        </button>
      </form>
    </div>
  );
}
