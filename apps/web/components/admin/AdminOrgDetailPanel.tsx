"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { admin, type AdminLocationItem, type AdminOrgDetail, type AdminOrgQueueItem, type Role } from "@/lib/api";
import { QUEUE_STATUS_STYLE, toQueueStatus } from "@/components/admin/queueStatus";
import { AdminDetailSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { useConfirm } from "@/components/ui/Confirm";
import { Select } from "@/components/ui/Select";

const ROLES: Role[] = ["OWNER", "MANAGER", "STAFF"];
const LANGUAGES = ["en", "pt-BR"] as const;

export function AdminOrgDetailPanel({
  orgId,
  csrf,
  onError,
  onOrgChanged,
}: {
  orgId: string;
  csrf: string;
  onError: (err: unknown) => void;
  onOrgChanged: () => void;
}) {
  const t = useTranslations("admin");
  const confirm = useConfirm();
  const tp = useTranslations("places");
  const tt = useTranslations("team");
  const tc = useTranslations("common");
  const locale = useLocale();

  const [detail, setDetail] = useState<AdminOrgDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [zones, setZones] = useState<string[]>([]);

  // Add location form
  const [showAddLoc, setShowAddLoc] = useState(false);
  const [newLocName, setNewLocName] = useState("");
  const [newLocZone, setNewLocZone] = useState("America/Sao_Paulo");
  const [newLocLang, setNewLocLang] = useState<"en" | "pt-BR">(locale === "pt-BR" ? "pt-BR" : "en");

  // Edit location form
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [editLocName, setEditLocName] = useState("");
  const [editLocZone, setEditLocZone] = useState("");
  const [editLocLang, setEditLocLang] = useState<"en" | "pt-BR">("en");

  // Add queue form
  const [showAddQueue, setShowAddQueue] = useState(false);
  const [newQueueLocId, setNewQueueLocId] = useState("");
  const [newQueueName, setNewQueueName] = useState("");
  const [newQueuePrefix, setNewQueuePrefix] = useState("");

  // Edit queue form
  const [editingQueueCode, setEditingQueueCode] = useState<string | null>(null);
  const [editQueueName, setEditQueueName] = useState("");
  const [editQueueDesks, setEditQueueDesks] = useState("");

  // Add member form
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<Role>("STAFF");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await admin.organizationDetail(orgId);
      setDetail(data);
      setNewQueueLocId((prev) =>
        prev && data.locations.some((l) => l.id === prev) ? prev : (data.locations[0]?.id ?? ""),
      );
    } catch (e) {
      onError(e);
    } finally {
      setLoading(false);
    }
  }, [orgId, onError]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setZones(typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []);
  }, []);

  async function runAction(key: string, fn: () => Promise<void>, noticeMsg: string) {
    setBusyKey(key);
    try {
      await fn();
      await load();
      onOrgChanged();
      toast.success(noticeMsg);
    } catch (err) {
      onError(err);
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCreateLocation(e: React.FormEvent) {
    e.preventDefault();
    if (!newLocName.trim()) return;
    await runAction(
      "create-loc",
      async () => {
        await admin.createLocation(csrf, orgId, {
          name: newLocName.trim(),
          timeZone: newLocZone.trim() || undefined,
          language: newLocLang,
        });
        setNewLocName("");
        setShowAddLoc(false);
      },
      t("locationCreatedNotice"),
    );
  }

  function startEditLocation(loc: AdminLocationItem) {
    setEditingLocId(loc.id);
    setEditLocName(loc.name);
    setEditLocZone(loc.timeZone);
    setEditLocLang(loc.language === "pt-BR" ? "pt-BR" : "en");
  }

  async function handleUpdateLocation(e: React.FormEvent, locationId: string) {
    e.preventDefault();
    if (!editLocName.trim()) return;
    await runAction(
      `loc-${locationId}`,
      async () => {
        await admin.updateLocation(csrf, locationId, {
          name: editLocName.trim(),
          timeZone: editLocZone.trim() || undefined,
          language: editLocLang,
        });
        setEditingLocId(null);
      },
      t("locationUpdatedNotice"),
    );
  }

  async function handleDeleteLocation(loc: AdminLocationItem) {
    if (
      !(await confirm({
        title: t("locationDeleteTitle", { name: loc.name }),
        body: t("locationDeleteBody"),
        action: t("actionDelete"),
        danger: true,
      }))
    )
      return;
    await runAction(
      `loc-${loc.id}`,
      async () => {
        await admin.deleteLocation(csrf, loc.id);
      },
      t("locationDeletedNotice", { name: loc.name }),
    );
  }

  async function handleCreateQueue(e: React.FormEvent) {
    e.preventDefault();
    if (!newQueueLocId || !newQueueName.trim()) return;
    await runAction(
      "create-queue",
      async () => {
        await admin.createQueue(csrf, newQueueLocId, {
          name: newQueueName.trim(),
          prefix: newQueuePrefix.trim() || undefined,
        });
        setNewQueueName("");
        setNewQueuePrefix("");
        setShowAddQueue(false);
      },
      t("queueCreatedNotice"),
    );
  }

  function startEditQueue(q: AdminOrgQueueItem) {
    setEditingQueueCode(q.code);
    setEditQueueName(q.name);
    setEditQueueDesks(q.desks.join(", "));
  }

  async function handleUpdateQueue(e: React.FormEvent, code: string) {
    e.preventDefault();
    if (!editQueueName.trim()) return;
    const desks = editQueueDesks
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    await runAction(
      `q-${code}`,
      async () => {
        await admin.updateQueue(csrf, code, {
          name: editQueueName.trim(),
          desks,
        });
        setEditingQueueCode(null);
      },
      t("queueUpdatedNotice", { code }),
    );
  }

  async function handleQueueStatus(code: string, action: "open" | "pause" | "close") {
    await runAction(`q-${code}`, () => admin.queueStatus(csrf, code, action), t("queueStatusUpdated", { code }));
  }

  async function handleArchiveQueue(code: string) {
    if (
      !(await confirm({
        title: t("queueArchiveTitle", { code }),
        body: t("queueArchiveBody"),
        action: t("actionArchive"),
        danger: true,
      }))
    )
      return;
    await runAction(`q-${code}`, () => admin.archiveQueue(csrf, code), t("queueArchivedNotice", { code }));
  }

  async function handleDeleteQueue(code: string) {
    if (
      !(await confirm({
        title: t("queueDeleteTitle", { code }),
        body: t("queueDeleteBody"),
        action: t("actionDelete"),
        danger: true,
      }))
    )
      return;
    await runAction(`q-${code}`, () => admin.deleteQueue(csrf, code), t("queueDeletedNotice", { code }));
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!newMemberEmail.trim()) return;
    await runAction(
      "add-member",
      async () => {
        await admin.addMember(csrf, orgId, {
          email: newMemberEmail.trim(),
          role: newMemberRole,
        });
        setNewMemberEmail("");
        setNewMemberRole("STAFF");
        setShowAddMember(false);
      },
      t("memberAddedNotice"),
    );
  }

  async function handleRoleChange(accountId: string, email: string, role: Role) {
    await runAction(
      `m-${accountId}`,
      () => admin.updateMemberRole(csrf, orgId, accountId, role),
      t("memberRoleUpdatedNotice", { email }),
    );
  }

  async function handleRemoveMember(accountId: string, email: string) {
    if (!(await confirm({ title: t("memberRemoveTitle", { email }), action: t("actionRemove"), danger: true }))) return;
    await runAction(
      `m-${accountId}`,
      () => admin.removeMember(csrf, orgId, accountId),
      t("memberRemovedNotice", { email }),
    );
  }

  async function handleRevokeInvite(inviteId: string, email: string) {
    await runAction(`inv-${inviteId}`, () => admin.revokeInvite(csrf, inviteId), t("inviteRevokedNotice", { email }));
  }

  if (loading && !detail) {
    return <AdminDetailSkeleton label={tc("loading")} />;
  }

  if (!detail) return null;

  return (
    <div className="mt-4 grid gap-5 border-t border-hairline pt-4">
      <datalist id="admin-time-zones">
        {zones.map((z) => (
          <option key={z} value={z} />
        ))}
      </datalist>

      {/* Locations */}
      <section aria-label={t("locationsSection")} className="grid gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
            {t("locationsSection")} ({detail.locations.length})
          </h3>
          {!detail.demo && (
            <button
              type="button"
              className="btn btn-quiet min-h-8 px-3 text-xs"
              onClick={() => setShowAddLoc((v) => !v)}
            >
              {showAddLoc ? t("cancel") : `+ ${t("addLocation")}`}
            </button>
          )}
        </div>

        {showAddLoc && (
          <form
            onSubmit={handleCreateLocation}
            className="grid gap-2.5 rounded-md bg-bg p-3 shadow-[inset_0_0_0_1px_var(--hairline)] sm:grid-cols-3"
          >
            <input
              className="field min-h-9 text-xs"
              placeholder={t("locationNamePlaceholder")}
              maxLength={60}
              value={newLocName}
              onChange={(e) => setNewLocName(e.target.value)}
              required
            />
            <input
              className="field min-h-9 text-xs"
              list="admin-time-zones"
              placeholder={t("locationTimezone")}
              value={newLocZone}
              onChange={(e) => setNewLocZone(e.target.value)}
            />
            <div className="flex items-center gap-2">
              <Select
                label={tp("language")}
                hideLabel
                className="min-h-9 text-xs"
                value={newLocLang}
                options={LANGUAGES.map((tag) => ({ value: tag, label: tp(`language${tag}`) }))}
                onChange={setNewLocLang}
              />
              <button
                type="submit"
                className="btn btn-primary min-h-9 px-3 text-xs"
                disabled={busyKey === "create-loc"}
                aria-busy={busyKey === "create-loc"}
              >
                {busyKey === "create-loc" && <Spinner className="size-3" />}
                {t("save")}
              </button>
            </div>
          </form>
        )}

        {detail.locations.length === 0 ? (
          <p className="text-xs text-fg-muted">{t("noLocations")}</p>
        ) : (
          <ul className="grid gap-2">
            {detail.locations.map((loc) => {
              const busy = busyKey === `loc-${loc.id}`;
              const editing = editingLocId === loc.id;
              return (
                <li key={loc.id} className="rounded-md bg-bg p-3 shadow-[inset_0_0_0_1px_var(--hairline)]">
                  {editing ? (
                    <form onSubmit={(e) => handleUpdateLocation(e, loc.id)} className="grid gap-2 sm:grid-cols-4">
                      <input
                        className="field min-h-9 text-xs"
                        maxLength={60}
                        value={editLocName}
                        onChange={(e) => setEditLocName(e.target.value)}
                        required
                      />
                      <input
                        className="field min-h-9 text-xs"
                        list="admin-time-zones"
                        value={editLocZone}
                        onChange={(e) => setEditLocZone(e.target.value)}
                      />
                      <Select
                        label={tp("language")}
                        hideLabel
                        className="min-h-9 text-xs"
                        value={editLocLang}
                        options={LANGUAGES.map((tag) => ({ value: tag, label: tp(`language${tag}`) }))}
                        onChange={setEditLocLang}
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="submit"
                          className="btn btn-primary min-h-9 px-3 text-xs"
                          disabled={busy}
                          aria-busy={busy}
                        >
                          {busy && <Spinner className="size-3" />}
                          {t("save")}
                        </button>
                        <button
                          type="button"
                          className="btn btn-quiet min-h-9 px-3 text-xs"
                          onClick={() => setEditingLocId(null)}
                        >
                          {t("cancel")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-sm font-medium">{loc.name}</span>
                        <span className="ml-2 text-xs text-fg-muted">
                          {loc.timeZone} · {loc.language} · {t("locationQueues", { count: loc.queueCount })}
                        </span>
                      </div>
                      {!detail.demo && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            className="btn btn-quiet min-h-8 px-2.5 text-xs"
                            disabled={busy}
                            onClick={() => startEditLocation(loc)}
                          >
                            {t("actionEdit")}
                          </button>
                          <button
                            type="button"
                            className="btn btn-quiet min-h-8 px-2.5 text-xs text-danger"
                            disabled={busy || loc.queueCount > 0}
                            title={loc.queueCount > 0 ? t("locationHasQueuesHint") : undefined}
                            onClick={() => handleDeleteLocation(loc)}
                          >
                            {t("actionDelete")}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Queues */}
      <section aria-label={t("orgQueuesSection")} className="grid gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
            {t("orgQueuesSection")} ({detail.queues.length})
          </h3>
          {!detail.demo && detail.locations.length > 0 && (
            <button
              type="button"
              className="btn btn-quiet min-h-8 px-3 text-xs"
              onClick={() => setShowAddQueue((v) => !v)}
            >
              {showAddQueue ? t("cancel") : `+ ${t("addQueue")}`}
            </button>
          )}
        </div>

        {showAddQueue && detail.locations.length > 0 && (
          <form
            onSubmit={handleCreateQueue}
            className="grid gap-2.5 rounded-md bg-bg p-3 shadow-[inset_0_0_0_1px_var(--hairline)] sm:grid-cols-4"
          >
            <Select
              label={tp("locationName")}
              hideLabel
              className="min-h-9 text-xs"
              value={newQueueLocId}
              options={detail.locations.map((loc) => ({ value: loc.id, label: loc.name }))}
              onChange={setNewQueueLocId}
            />
            <input
              className="field min-h-9 text-xs sm:col-span-2"
              placeholder={t("queueNamePlaceholder")}
              maxLength={60}
              value={newQueueName}
              onChange={(e) => setNewQueueName(e.target.value)}
              required
            />
            <div className="flex items-center gap-2">
              <input
                className="field min-h-9 w-16 text-center font-mono text-xs uppercase"
                placeholder={t("queuePrefixPlaceholder")}
                maxLength={1}
                value={newQueuePrefix}
                onChange={(e) => setNewQueuePrefix(e.target.value.toUpperCase())}
              />
              <button
                type="submit"
                className="btn btn-primary min-h-9 px-3 text-xs"
                disabled={busyKey === "create-queue"}
                aria-busy={busyKey === "create-queue"}
              >
                {busyKey === "create-queue" && <Spinner className="size-3" />}
                {t("save")}
              </button>
            </div>
          </form>
        )}

        {detail.queues.length === 0 ? (
          <p className="text-xs text-fg-muted">{t("noQueuesInOrg")}</p>
        ) : (
          <ul className="grid gap-2">
            {detail.queues.map((q) => {
              const busy = busyKey === `q-${q.code}`;
              const editing = editingQueueCode === q.code;
              const st = toQueueStatus(q.status);
              return (
                <li key={q.code} className="rounded-md bg-bg p-3 shadow-[inset_0_0_0_1px_var(--hairline)]">
                  {editing ? (
                    <form onSubmit={(e) => handleUpdateQueue(e, q.code)} className="grid gap-2 sm:grid-cols-3">
                      <input
                        className="field min-h-9 text-xs"
                        maxLength={60}
                        value={editQueueName}
                        onChange={(e) => setEditQueueName(e.target.value)}
                        required
                      />
                      <input
                        className="field min-h-9 text-xs"
                        placeholder={t("queueDesksPlaceholder")}
                        value={editQueueDesks}
                        onChange={(e) => setEditQueueDesks(e.target.value)}
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="submit"
                          className="btn btn-primary min-h-9 px-3 text-xs"
                          disabled={busy}
                          aria-busy={busy}
                        >
                          {busy && <Spinner className="size-3" />}
                          {t("save")}
                        </button>
                        <button
                          type="button"
                          className="btn btn-quiet min-h-9 px-3 text-xs"
                          onClick={() => setEditingQueueCode(null)}
                        >
                          {t("cancel")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-medium">{q.name}</span>
                          <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
                            {q.code}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${QUEUE_STATUS_STYLE[st]}`}>
                            {tp(`status${st}`)}
                          </span>
                          {q.archived && (
                            <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger">
                              {t("archivedBadge")}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-fg-muted tabular-nums">
                          {q.locationName ? `${q.locationName} · ` : ""}
                          {t("queueStats", { waiting: q.waiting, served: q.servedTotal, total: q.ticketsTotal })}
                          {q.desks.length > 0 ? ` · ${q.desks.join(", ")}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {!q.archived && (
                          <>
                            <Link href={`/console/${q.code}`} className="btn btn-quiet min-h-8 px-2.5 text-xs">
                              {t("openConsole")}
                            </Link>
                            <Link href={`/display/${q.code}`} className="btn btn-quiet min-h-8 px-2.5 text-xs">
                              {t("openDisplay")}
                            </Link>
                            <Link href={`/poster/${q.code}`} className="btn btn-quiet min-h-8 px-2.5 text-xs">
                              {tp("poster")}
                            </Link>
                            {!detail.demo && (
                              <button
                                type="button"
                                className="btn btn-quiet min-h-8 px-2.5 text-xs"
                                disabled={busy}
                                onClick={() => startEditQueue(q)}
                              >
                                {t("actionEdit")}
                              </button>
                            )}
                            {q.status !== "OPEN" && (
                              <button
                                type="button"
                                className="btn btn-quiet min-h-8 px-2.5 text-xs"
                                disabled={busy}
                                onClick={() => handleQueueStatus(q.code, "open")}
                              >
                                {t("actionOpen")}
                              </button>
                            )}
                            {q.status === "OPEN" && (
                              <button
                                type="button"
                                className="btn btn-quiet min-h-8 px-2.5 text-xs"
                                disabled={busy}
                                onClick={() => handleQueueStatus(q.code, "pause")}
                              >
                                {t("actionPause")}
                              </button>
                            )}
                            {q.status !== "CLOSED" && (
                              <button
                                type="button"
                                className="btn btn-quiet min-h-8 px-2.5 text-xs"
                                disabled={busy}
                                onClick={() => handleQueueStatus(q.code, "close")}
                              >
                                {t("actionClose")}
                              </button>
                            )}
                            {!detail.demo && (
                              <button
                                type="button"
                                className="btn btn-quiet min-h-8 px-2.5 text-xs"
                                disabled={busy}
                                onClick={() => handleArchiveQueue(q.code)}
                              >
                                {t("actionArchive")}
                              </button>
                            )}
                          </>
                        )}
                        {!detail.demo && (
                          <button
                            type="button"
                            className="btn btn-quiet min-h-8 px-2.5 text-xs text-danger"
                            disabled={busy}
                            onClick={() => handleDeleteQueue(q.code)}
                          >
                            {t("actionDelete")}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Team & Pending Invites */}
      {!detail.demo && (
        <section aria-label={t("orgTeamSection")} className="grid gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
              {t("orgTeamSection")} ({detail.members.length})
            </h3>
            <button
              type="button"
              className="btn btn-quiet min-h-8 px-3 text-xs"
              onClick={() => setShowAddMember((v) => !v)}
            >
              {showAddMember ? t("cancel") : `+ ${t("addMember")}`}
            </button>
          </div>

          {showAddMember && (
            <form
              onSubmit={handleAddMember}
              className="grid gap-2.5 rounded-md bg-bg p-3 shadow-[inset_0_0_0_1px_var(--hairline)] sm:grid-cols-3"
            >
              <input
                type="email"
                className="field min-h-9 text-xs sm:col-span-2"
                placeholder={t("memberEmailPlaceholder")}
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                required
              />
              <div className="flex items-center gap-2">
                <Select
                  label={tt("role")}
                  hideLabel
                  className="min-h-9 text-xs"
                  value={newMemberRole}
                  options={ROLES.map((r) => ({ value: r, label: tp(`role${r}`) }))}
                  onChange={setNewMemberRole}
                />
                <button
                  type="submit"
                  className="btn btn-primary min-h-9 px-3 text-xs"
                  disabled={busyKey === "add-member"}
                  aria-busy={busyKey === "add-member"}
                >
                  {busyKey === "add-member" && <Spinner className="size-3" />}
                  {t("save")}
                </button>
              </div>
            </form>
          )}

          {detail.members.length === 0 ? (
            <p className="text-xs text-fg-muted">{t("noMembersInOrg")}</p>
          ) : (
            <ul className="grid gap-2">
              {detail.members.map((m) => {
                const busy = busyKey === `m-${m.accountId}`;
                return (
                  <li
                    key={m.accountId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-bg p-3 shadow-[inset_0_0_0_1px_var(--hairline)]"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-medium">{m.email}</span>
                      {m.name && <span className="ml-2 text-xs text-fg-muted">({m.name})</span>}
                      {m.suspended && (
                        <span className="ml-2 rounded-full bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger">
                          {t("suspendedBadge")}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Select
                        label={t("memberRoleLabel", { email: m.email })}
                        hideLabel
                        className="min-h-9 w-32 text-xs"
                        disabled={busy}
                        value={m.role}
                        options={ROLES.map((r) => ({ value: r, label: tp(`role${r}`) }))}
                        onChange={(next) => void handleRoleChange(m.accountId, m.email, next)}
                      />
                      <button
                        type="button"
                        className="btn btn-quiet min-h-8 px-2.5 text-xs text-danger"
                        disabled={busy}
                        aria-busy={busy}
                        onClick={() => void handleRemoveMember(m.accountId, m.email)}
                      >
                        {busy && <Spinner className="size-3" />}
                        {t("actionRemove")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {detail.pendingInvites.length > 0 && (
            <div className="grid gap-1.5 pt-1">
              <p className="text-xs font-medium text-fg-muted">{t("pendingInvitesLabel")}</p>
              <ul className="grid gap-1.5">
                {detail.pendingInvites.map((inv) => {
                  const busy = busyKey === `inv-${inv.id}`;
                  return (
                    <li
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-bg px-3 py-2 text-xs shadow-[inset_0_0_0_1px_var(--hairline)]"
                    >
                      <span>
                        <span className="font-mono">{inv.email}</span> · {tp(`role${inv.role}`)}
                      </span>
                      <button
                        type="button"
                        className="btn btn-quiet min-h-7 px-2 text-xs text-danger"
                        disabled={busy}
                        aria-busy={busy}
                        onClick={() => void handleRevokeInvite(inv.id, inv.email)}
                      >
                        {busy && <Spinner className="size-3" />}
                        {t("actionRevokeInvite")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
