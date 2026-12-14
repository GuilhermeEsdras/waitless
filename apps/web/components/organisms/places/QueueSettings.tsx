"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { ErrorNote } from "@/components/molecules/ErrorNote";
import { Field } from "@/components/molecules/Field";
import { Sheet } from "@/components/molecules/Sheet";
import { places, type QueueSummary } from "@/lib/api";
import { DeskEditor } from "./DeskEditor";

/** Everything that rarely changes about a queue, out of the way of the card used all day. */
export function QueueSettings({
  queue,
  csrfToken,
  open,
  onOpenChange,
  onChanged,
}: {
  queue: QueueSummary;
  csrfToken: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => Promise<unknown> | void;
}) {
  const t = useTranslations("places");
  const [busy, setBusy] = useState<"name" | "desks" | null>(null);
  const [error, setError] = useState<unknown>();

  async function save(what: "name" | "desks", change: { name?: string; desks?: string[] }) {
    setBusy(what);
    setError(undefined);
    try {
      await places.updateQueue(csrfToken, queue.code, change);
      await onChanged();
      if (change.name) toast.success(t("queueSaved", { name: change.name }));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t("queueSettings")} description={queue.name}>
      <div className="grid gap-8">
        <NameForm name={queue.name} busy={busy === "name"} onSave={(name) => save("name", { name })} />
        <div data-desks>
          <DeskEditor desks={queue.desks} busy={busy !== null} onChange={(desks) => save("desks", { desks })} />
        </div>
        <ErrorNote error={error} />
        {queue.staffLink && <p className="text-sm text-fg-muted">{t("staffLinkOn")}</p>}
      </div>
    </Sheet>
  );
}

function NameForm({ name, busy, onSave }: { name: string; busy: boolean; onSave: (name: string) => void }) {
  const t = useTranslations("places");
  const [value, setValue] = useState(name);
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(value.trim());
      }}
    >
      <Field label={t("name")} compact className="min-w-0 flex-1">
        <Input required maxLength={60} value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <Button type="submit" variant="quiet" disabled={busy || !value.trim() || value.trim() === name} busy={busy}>
        {t("save")}
      </Button>
    </form>
  );
}
