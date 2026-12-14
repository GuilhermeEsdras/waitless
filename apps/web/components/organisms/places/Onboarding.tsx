"use client";

import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Spinner } from "@/components/atoms/Spinner";
import { ErrorNote } from "@/components/molecules/ErrorNote";
import { Field } from "@/components/molecules/Field";
import { places } from "@/lib/api";

// The browser defaults usually work. Load the time zone search only when changing them.
const LocaleFields = dynamic(() => import("@/components/molecules/LocaleFields").then((m) => m.LocaleFields), {
  loading: () => <Spinner />,
});

/** Business name and first queue, nothing else: language and time zone come from this browser. */
export function Onboarding({ csrfToken, onDone }: { csrfToken: string; onDone: (organizationId: string) => void }) {
  const t = useTranslations("places");
  const locale = useLocale();
  const [name, setName] = useState("");
  const [queueName, setQueueName] = useState("");
  const [language, setLanguage] = useState<string>(locale);
  const [timeZone, setTimeZone] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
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
        <Field label={t("businessName")}>
          <Input
            required
            maxLength={60}
            autoComplete="organization"
            value={name}
            placeholder={t("businessPlaceholder")}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label={t("queueName")} hint={t("queueHint")}>
          <Input
            maxLength={60}
            value={queueName}
            placeholder={t("queuePlaceholder")}
            aria-describedby="queue-hint"
            onChange={(e) => setQueueName(e.target.value)}
          />
        </Field>
        {editing ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <LocaleFields language={language} timeZone={timeZone} onLanguage={setLanguage} onTimeZone={setTimeZone} />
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
        <Button type="submit" busy={busy}>
          {busy ? t("creating") : t("create")}{" "}
          {!busy && (
            <span className="arrow" aria-hidden>
              →
            </span>
          )}
        </Button>
      </form>
    </div>
  );
}
