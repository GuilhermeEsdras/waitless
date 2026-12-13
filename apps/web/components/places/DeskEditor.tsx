"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Spinner } from "@/components/Spinner";

// Same limits as QueuePolicy in the API.
const MAX_DESKS = 20;
const DESK_MAX = 20;

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** "Chair" times three becomes Chair 1, Chair 2 and Chair 3, carrying on from the numbers already taken. */
export function deskSeries(name: string, count: number, existing: string[]): string[] {
  const base = name.trim();
  if (!base) return [];
  if (count <= 1) return existing.some((d) => sameName(d, base)) ? [] : [base.slice(0, DESK_MAX)];
  const added: string[] = [];
  for (let n = 1; added.length < count && existing.length + added.length < MAX_DESKS; n++) {
    const candidate = `${base.slice(0, DESK_MAX - String(n).length - 1)} ${n}`;
    if (!existing.some((d) => sameName(d, candidate))) added.push(candidate);
  }
  return added;
}

/** Registers the counters, chairs or tables of one queue, one by one or many at once. */
export function DeskEditor({
  desks,
  busy,
  onChange,
}: {
  desks: string[];
  busy: boolean;
  onChange: (next: string[]) => Promise<void>;
}) {
  const t = useTranslations("places");
  const [name, setName] = useState("");
  const [count, setCount] = useState(1);
  const room = MAX_DESKS - desks.length;
  const added = deskSeries(name, Math.min(count, room), desks);

  return (
    <div className="grid gap-3">
      <div>
        <p className="font-medium text-fg">{t("desksTitle")}</p>
        <p className="text-xs text-fg-muted">{t("desksHint")}</p>
      </div>
      {desks.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {desks.map((desk) => (
            <li
              key={desk}
              className="inline-flex items-center gap-1 rounded-full bg-bg py-1 pr-1 pl-3 text-xs font-medium text-fg shadow-[inset_0_0_0_1px_var(--hairline)]"
            >
              {desk}
              <button
                type="button"
                disabled={busy}
                aria-label={t("removeDesk", { name: desk })}
                className="grid size-7 place-items-center rounded-full text-base text-fg-muted hover:bg-hairline hover:text-danger"
                onClick={() => onChange(desks.filter((d) => d !== desk))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {room > 0 && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!added.length) return;
            await onChange([...desks, ...added]);
            setName("");
            setCount(1);
          }}
        >
          <label className="grid min-w-40 flex-1 gap-1.5">
            <span className="text-xs font-medium text-fg-muted">{t("deskName")}</span>
            <input
              className="field min-h-11"
              maxLength={DESK_MAX}
              value={name}
              placeholder={t("deskPlaceholder")}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="grid w-24 gap-1.5">
            <span className="text-xs font-medium text-fg-muted">{t("deskCount")}</span>
            <select
              className="field min-h-11"
              value={Math.min(count, room)}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {Array.from({ length: room }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-quiet min-h-11" disabled={busy || !added.length} aria-busy={busy}>
            {busy && <Spinner className="size-3.5" />}
            {t("addDesks", { count: Math.max(1, added.length) })}
          </button>
          {added.length > 1 && (
            <p className="w-full text-xs text-fg-muted">
              {t("desksPreview", { first: added[0], last: added[added.length - 1] })}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
