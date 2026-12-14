"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { PlusIcon } from "@/components/atoms/icons";
import { Input } from "@/components/atoms/Input";
import { Field } from "@/components/molecules/Field";
import { ErrorNote } from "./ErrorNote";
import { Modal } from "./Modal";

/** A button that opens a one-field dialog to add something: a queue, a location. */
export function AddButton({
  label,
  field,
  placeholder,
  hint,
  onAdd,
}: {
  label: string;
  /** The name of the one field, for example "Queue name". */
  field: string;
  placeholder: string;
  hint: string;
  onAdd: (name: string) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="quiet" size="sm" icon={<PlusIcon size={16} weight="bold" />} onClick={() => setOpen(true)}>
        {label}
      </Button>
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
      <Field label={field} compact>
        <Input
          required
          maxLength={60}
          value={name}
          placeholder={placeholder}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <ErrorNote error={error} />
      <Button type="submit" className="w-full" disabled={busy || !name.trim()} busy={busy}>
        {busy ? t("adding") : t("add")}
      </Button>
    </form>
  );
}
