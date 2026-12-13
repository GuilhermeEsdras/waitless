"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminOrgDetailPanel } from "@/components/admin/AdminOrgDetailPanel";
import { AdminListSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { useConfirm } from "@/components/ui/Confirm";
import { admin, type AdminOrgItem } from "@/lib/api";

type OrgFilter = "all" | "real" | "guest";

export function AdminOrgsTab({
  csrf,
  initialSelectedId,
  onClearSelected,
  onChanged,
  onError,
}: {
  csrf: string;
  initialSelectedId?: string | null;
  onClearSelected?: () => void;
  onChanged?: () => void;
  onError: (err: unknown) => void;
}) {
  const t = useTranslations("admin");
  const confirm = useConfirm();
  const tc = useTranslations("common");
  const locale = useLocale();
  const [filter, setFilter] = useState<OrgFilter>("all");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<AdminOrgItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(initialSelectedId ?? null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      setExpandedId(initialSelectedId);
      setFilter("all");
    }
  }, [initialSelectedId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await admin.organizations(filter, search));
    } catch (e) {
      onError(e);
    } finally {
      setLoading(false);
    }
  }, [filter, search, onError]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function saveRename(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!draftName.trim()) return;
    setBusyAction(`${id}:rename`);
    try {
      await admin.renameOrganization(csrf, id, draftName.trim());
      setEditingId(null);
      toast.success(t("orgRenamedNotice"));
      await load();
      onChanged?.();
    } catch (err) {
      onError(err);
    } finally {
      setBusyAction(null);
    }
  }

  async function remove(org: AdminOrgItem) {
    if (
      !(await confirm({
        title: t("orgDeleteTitle", { name: org.name }),
        body: t("orgDeleteBody"),
        action: t("actionDelete"),
        danger: true,
      }))
    )
      return;
    setBusyAction(`${org.id}:delete`);
    try {
      await admin.deleteOrganization(csrf, org.id);
      if (expandedId === org.id) {
        setExpandedId(null);
        onClearSelected?.();
      }
      toast.success(t("orgDeletedNotice", { name: org.name }));
      await load();
      onChanged?.();
    } catch (err) {
      onError(err);
    } finally {
      setBusyAction(null);
    }
  }

  function toggleExpand(id: string) {
    setExpandedId((current) => {
      const next = current === id ? null : id;
      if (next === null) onClearSelected?.();
      return next;
    });
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "2-digit" });

  return (
    <section className="mt-6 grid gap-4" aria-label={t("tabOrgs")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-full bg-surface p-1 shadow-[inset_0_0_0_1px_var(--hairline)]">
          {(["all", "real", "guest"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
                filter === option ? "bg-fg text-bg" : "text-fg-muted hover:text-fg"
              }`}
            >
              {t(`orgFilter_${option}`)}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="field min-h-10 max-w-xs text-sm"
          placeholder={t("searchOrgs")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && items.length === 0 ? (
        <AdminListSkeleton label={tc("loading")} />
      ) : items.length === 0 ? (
        <p className="rounded-lg bg-surface p-6 text-sm text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid gap-3">
          {items.map((org) => {
            const busy = busyAction?.startsWith(`${org.id}:`) ?? false;
            const isEditing = editingId === org.id;
            return (
              <li key={org.id} className="panel p-4">
                {isEditing ? (
                  <form onSubmit={(e) => saveRename(e, org.id)} className="flex flex-wrap items-center gap-2">
                    <input
                      className="field min-h-10 max-w-xs text-sm"
                      maxLength={60}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="btn btn-primary min-h-10 px-4 text-xs"
                      disabled={busy}
                      aria-busy={busyAction === `${org.id}:rename`}
                    >
                      {busyAction === `${org.id}:rename` && <Spinner className="size-3.5" />}
                      {t("save")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-quiet min-h-10 px-4 text-xs"
                      onClick={() => setEditingId(null)}
                    >
                      {t("cancel")}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{org.name}</span>
                        {org.demo && (
                          <span className="rounded-full bg-accent/10 px-2 py-0.5 font-mono text-xs font-semibold text-accent">
                            DEMO
                          </span>
                        )}
                        {org.guest && !org.demo && (
                          <span className="rounded-full bg-hairline px-2 py-0.5 text-xs text-fg-muted">
                            {t("guestBadge")}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-fg-muted tabular-nums">
                        {org.ownerEmails.length > 0 ? `${org.ownerEmails.join(", ")} · ` : ""}
                        {t("orgStats", {
                          members: org.members,
                          locations: org.locations,
                          queues: org.activeQueues,
                          tickets: org.ticketsTotal,
                        })}{" "}
                        · {formatDate(org.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-expanded={expandedId === org.id}
                        className="btn btn-primary min-h-9 px-3 text-xs"
                        disabled={busy}
                        onClick={() => toggleExpand(org.id)}
                      >
                        {expandedId === org.id ? t("actionClosePanel") : t("actionManage")}
                      </button>
                      {!org.demo && (
                        <>
                          <button
                            type="button"
                            className="btn btn-quiet min-h-9 px-3 text-xs"
                            disabled={busy}
                            onClick={() => {
                              setEditingId(org.id);
                              setDraftName(org.name);
                            }}
                          >
                            {t("actionRename")}
                          </button>
                          <button
                            type="button"
                            className="btn btn-quiet min-h-9 px-3 text-xs text-danger"
                            disabled={busy}
                            aria-busy={busyAction === `${org.id}:delete`}
                            onClick={() => remove(org)}
                          >
                            {busyAction === `${org.id}:delete` && <Spinner className="size-3" />}
                            {t("actionDelete")}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {expandedId === org.id && (
                  <AdminOrgDetailPanel
                    orgId={org.id}
                    csrf={csrf}
                    onError={onError}
                    onOrgChanged={() => {
                      void load();
                      onChanged?.();
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
