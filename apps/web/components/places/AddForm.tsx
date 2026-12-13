"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Spinner } from "@/components/Spinner";

/** A one-field form that adds something (a queue, a location) and clears itself. */
export function AddForm({
  label,
  placeholder,
  hint,
  onAdd,
}: {
  label: string;
  placeholder: string;
  hint?: string;
  onAdd: (name: string) => Promise<unknown>;
}) {
  const t = useTranslations("places");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  return (
    <form
      className="grid gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
          await onAdd(name);
          setName("");
        } catch (err) {
          setError(err);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="grid gap-2">
        <span className="font-medium">{label}</span>
        <span className="flex gap-2">
          <input
            className="field"
            required
            maxLength={60}
            value={name}
            placeholder={placeholder}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="btn btn-quiet shrink-0" disabled={busy} aria-busy={busy}>
            {busy && <Spinner className="size-3.5" />}
            {busy ? t("adding") : t("add")}
          </button>
        </span>
      </label>
      {hint && <span className="text-sm text-fg-muted">{hint}</span>}
      <ErrorNote error={error} />
    </form>
  );
}
