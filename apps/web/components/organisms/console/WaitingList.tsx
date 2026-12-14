"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { IconButton } from "@/components/atoms/IconButton";
import { PlusIcon, XIcon } from "@/components/atoms/icons";
import { Input } from "@/components/atoms/Input";
import { AnimatedItem, AnimatedList } from "@/components/molecules/AnimatedList";
import { Field } from "@/components/molecules/Field";
import type { Console } from "@/lib/api";
import { actionKey } from "./Stage";

/** Adds someone who has no phone with them. Resolves to false when it failed, so the name stays typed. */
export function WalkInForm({
  disabled,
  busy,
  onAdd,
}: {
  disabled: boolean;
  busy: boolean;
  onAdd: (name: string) => Promise<boolean>;
}) {
  const t = useTranslations("console");
  const [name, setName] = useState("");
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onAdd(name)) setName("");
      }}
    >
      <Field label={t("walkIn")} compact className="min-w-0 flex-1">
        <Input
          className="min-h-12"
          maxLength={30}
          value={name}
          placeholder={t("walkInName")}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Button type="submit" variant="quiet" disabled={disabled} busy={busy} icon={<PlusIcon size={16} weight="bold" />}>
        {t("walkInAdd")}
      </Button>
    </form>
  );
}

/** Everyone in line, first at the top. Someone called leaves the list and the rest move up. */
export function WaitingList({
  people,
  busyAction,
  onRemove,
  empty,
}: {
  people: Console["waiting"];
  busyAction: string | null;
  onRemove: (number: string) => void;
  empty: ReactNode;
}) {
  const t = useTranslations("console");
  if (people.length === 0) return empty;
  return (
    <AnimatedList className="divide-y divide-hairline">
      {people.map((person) => (
        <AnimatedItem key={person.number} className="flex items-center gap-3 py-1.5">
          <span className="w-20 shrink-0 font-display text-3xl leading-none font-bold tabular-nums">
            {person.number}
          </span>
          <span className="min-w-0 flex-1 truncate text-fg-muted">{person.firstName}</span>
          <IconButton
            danger
            disabled={busyAction !== null}
            busy={busyAction === actionKey(person.number, "cancel")}
            label={t("removeTicket", { number: person.number })}
            onClick={() => onRemove(person.number)}
          >
            <XIcon size={20} />
          </IconButton>
        </AnimatedItem>
      ))}
    </AnimatedList>
  );
}
