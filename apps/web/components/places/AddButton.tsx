"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Spinner } from "@/components/Spinner";
import { Modal } from "@/components/ui/Modal";
import { PlusIcon } from "@/components/ui/icons";

/** A button that opens a one-field dialog to add something: a queue, a location. */
export function AddButton({
  label,
  field,
  placeholder,
  hint,
  className = "btn btn-quiet min-h-11",
  onAdd,
}: {
  label: string;
  /** The name of the one field, for example "Queue name". */
  field: string;
  placeholder: string;
  hint: string;
  className?: string;
  onAdd: (name: string) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <PlusIcon size={16} weight="bold" />
        {label}
      </button>
      <Modal open={open} onOpenChange={setOpen} title={label} description={hint}>
        <AddForm
          field={field}
          placeholder={placeholder}
          onAdd={async (name) => {
            await onAdd(name);
            setOpen(false);
          }}
        />
      </Modal>
    </>
  );
}

function AddForm({
  field,
  placeholder,
  onAdd,
}: {
  field: string;
  placeholder: string;
  onAdd: (name: string) => Promise<unknown>;
}) {
  const t = useTranslations("places");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
          await onAdd(name.trim());
        } catch (err) {
          setError(err);
          setBusy(false);
        }
      }}
    >
      <label className="grid gap-1.5">
        <span className="text-sm font-medium">{field}</span>
        <input
          className="field"
          required
          maxLength={60}
          value={name}
          placeholder={placeholder}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <ErrorNote error={error} />
      <button className="btn btn-primary w-full" disabled={busy || !name.trim()} aria-busy={busy}>
        {busy && <Spinner />}
        {busy ? t("adding") : t("add")}
      </button>
    </form>
  );
}
