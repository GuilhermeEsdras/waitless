"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { useConfirm } from "@/components/molecules/Confirm";
import { AdminListSkeleton } from "@/components/organisms/admin/AdminSkeletons";
import { admin, type AdminAccountItem } from "@/lib/api";

export function AdminAccountsTab({
  csrf,
  selfEmail,
  onError,
}: {
  csrf: string;
  selfEmail: string;
  onError: (err: unknown) => void;
}) {
  const t = useTranslations("admin");
  const confirm = useConfirm();
  const tc = useTranslations("common");
  const locale = useLocale();
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<AdminAccountItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await admin.accounts(search));
    } catch (e) {
      onError(e);
    } finally {
      setLoading(false);
    }
  }, [search, onError]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function toggleSuspend(account: AdminAccountItem) {
    const yes = await confirm(
      account.suspended
        ? { title: t("accountUnsuspendTitle", { email: account.email }), action: t("actionUnsuspend") }
        : {
            title: t("accountSuspendTitle", { email: account.email }),
            body: t("accountSuspendBody"),
            action: t("actionSuspend"),
            danger: true,
          },
    );
    if (!yes) return;
    setBusyAction(`${account.id}:suspend`);
    try {
      if (account.suspended) {
        await admin.unsuspendAccount(csrf, account.id);
        toast.success(t("accountUnsuspendedNotice", { email: account.email }));
      } else {
        await admin.suspendAccount(csrf, account.id);
        toast.success(t("accountSuspendedNotice", { email: account.email }));
      }
      await load();
    } catch (e) {
      onError(e);
    } finally {
      setBusyAction(null);
    }
  }

  async function revoke(account: AdminAccountItem) {
    setBusyAction(`${account.id}:revoke`);
    try {
      const res = await admin.revokeSessions(csrf, account.id);
      toast.success(t("sessionsRevokedNotice", { count: res.revoked, email: account.email }));
      await load();
    } catch (e) {
      onError(e);
    } finally {
      setBusyAction(null);
    }
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "2-digit" });

  return (
    <section className="mt-6 grid gap-4" aria-label={t("tabAccounts")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-muted tabular-nums">{t("accountsCount", { count: items.length })}</p>
        <Input
          type="search"
          className="min-h-10 max-w-xs text-sm"
          placeholder={t("searchAccounts")}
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
          {items.map((account) => {
            const isSelf = account.email.toLowerCase() === selfEmail.toLowerCase();
            const busy = busyAction?.startsWith(`${account.id}:`) ?? false;
            return (
              <li key={account.id} className="panel p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{account.email}</span>
                      {account.admin && <Badge tone="solid">{t("badge")}</Badge>}
                      {account.suspended && <Badge tone="danger">{t("suspendedBadge")}</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-fg-muted tabular-nums">
                      {account.name ? `${account.name} · ` : ""}
                      {t("accountStats", {
                        orgs: account.organizations,
                        sessions: account.activeSessions,
                      })}{" "}
                      · {formatDate(account.createdAt)}
                    </p>
                  </div>

                  {!isSelf && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="quiet"
                        size="xs"
                        disabled={busy || account.activeSessions === 0}
                        busy={busyAction === `${account.id}:revoke`}
                        onClick={() => revoke(account)}
                      >
                        {t("actionRevokeSessions")}
                      </Button>
                      <Button
                        variant="quiet"
                        size="xs"
                        className={account.suspended ? undefined : "text-danger"}
                        disabled={busy}
                        busy={busyAction === `${account.id}:suspend`}
                        onClick={() => toggleSuspend(account)}
                      >
                        {account.suspended ? t("actionUnsuspend") : t("actionSuspend")}
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
