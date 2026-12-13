"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { Spinner } from "@/components/Spinner";
import { AnimatedItem, AnimatedList } from "@/components/ui/AnimatedList";
import { PlusIcon, XIcon } from "@/components/ui/icons";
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
      <label className="grid min-w-0 flex-1 gap-1.5">
        <span className="text-sm font-medium">{t("walkIn")}</span>
        <input
          className="field min-h-12"
          maxLength={30}
          value={name}
          placeholder={t("walkInName")}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <button className="btn btn-quiet" disabled={disabled} aria-busy={busy}>
        {busy ? <Spinner className="size-4" /> : <PlusIcon size={16} weight="bold" />}
        {t("walkInAdd")}
      </button>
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
          <button
            type="button"
            className="icon-btn"
            data-danger
            disabled={busyAction !== null}
            aria-busy={busyAction === actionKey(person.number, "cancel")}
            aria-label={t("removeTicket", { number: person.number })}
            onClick={() => onRemove(person.number)}
          >
            {busyAction === actionKey(person.number, "cancel") ? <Spinner className="size-4" /> : <XIcon size={20} />}
          </button>
        </AnimatedItem>
      ))}
    </AnimatedList>
  );
}
