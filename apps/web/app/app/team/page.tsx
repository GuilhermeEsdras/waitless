"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { TeamSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { auth, canGrant, type Organization, places, type Role, type Session, team, type Team } from "@/lib/api";
import { currentOrganization } from "@/lib/storage";

const ROLES: Role[] = ["OWNER", "MANAGER", "STAFF"];

/** Who works here: members and their roles, invites by email, and leaving. */
export default function TeamPage() {
  const t = useTranslations("team");
  const p = useTranslations("places");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [session, setSession] = useState<Session>();
  const [organization, setOrganization] = useState<Organization>();
  const [data, setData] = useState<Team>();
  const [error, setError] = useState<unknown>();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("STAFF");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busy = busyAction !== null;
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const current = await auth.session();
      setSession(current);
      if (!current.account) return router.replace("/app");
      const memberships = await places.mine();
      const id = memberships.find((m) => m.id === currentOrganization.get())?.id ?? memberships[0]?.id;
      if (!id) return router.replace("/app");
      const [org, view] = await Promise.all([places.organization(id), team.view(id)]);
      setOrganization(org);
      setData(view);
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(key: string, action: () => Promise<unknown>, after?: () => void) {
    setBusyAction(key);
    setError(undefined);
    try {
      await action();
      after?.();
      await load();
    } catch (e) {
      setError(e);
    } finally {
      setBusyAction(null);
    }
  }

  const csrf = session?.csrfToken ?? "";
  const mine = data?.role;
  const grantable = mine ? ROLES.filter((r) => canGrant(mine, r)) : [];

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-5 pb-24">
        <Link href="/app" className="mt-6 inline-flex text-sm font-medium text-fg-muted hover:text-fg">
          <span aria-hidden>←&nbsp;</span>
          {t("back")}
        </Link>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em]">{t("title")}</h1>
        {organization && <p className="mt-1 text-fg-muted">{organization.name}</p>}
        <p className="mt-3 max-w-xl text-fg-muted">{t("lead")}</p>
        <div className="mt-6">
          <ErrorNote error={error} />
        </div>
        {notice && (
          <p
            key={notice}
            role="status"
            className="row-in mt-4 rounded-md bg-surface p-4 text-sm shadow-[inset_0_0_0_1px_var(--hairline)]"
          >
            {notice}
          </p>
        )}

        {!data && !error && <TeamSkeleton label={tc("loading")} />}

        {data && organization && mine && (
          <>
            <ul className="mt-6 divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
              {data.members.map((member) => {
                const label = member.name ?? member.email;
                const manageable = !member.you && mine !== "STAFF" && canGrant(mine, member.role);
                return (
                  <li
                    key={member.accountId}
                    className="row-in grid gap-3 px-5 py-4 sm:flex sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold [overflow-wrap:anywhere]">
                        {label} {member.you && <span className="font-normal text-fg-muted">({t("you")})</span>}
                      </p>
                      {member.name && <p className="text-sm [overflow-wrap:anywhere] text-fg-muted">{member.email}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {mine === "OWNER" && !member.you ? (
                        <select
                          className="field min-h-11 w-auto"
                          aria-label={`${t("role")}: ${label}`}
                          value={member.role}
                          disabled={busy}
                          onChange={(e) =>
                            run(`role-${member.accountId}`, () =>
                              team.changeRole(csrf, organization.id, member.accountId, e.target.value as Role),
                            )
                          }
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {p(`role${r}`)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-sm text-fg-muted">{p(`role${member.role}`)}</span>
                      )}
                      {manageable && (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
                          disabled={busy}
                          aria-busy={busyAction === `remove-${member.accountId}`}
                          onClick={() => {
                            if (window.confirm(t("removeConfirm", { name: label })))
                              run(`remove-${member.accountId}`, () =>
                                team.remove(csrf, organization.id, member.accountId),
                              );
                          }}
                        >
                          {busyAction === `remove-${member.accountId}` && <Spinner className="size-3.5" />}
                          {t("remove")}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {grantable.length > 0 && (
              <section className="mt-10 max-w-md">
                <h2 className="text-xl font-semibold">{t("inviteTitle")}</h2>
                <p className="mt-1 text-sm text-fg-muted">{t("inviteLead")}</p>
                <form
                  className="mt-4 grid gap-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      "invite",
                      () => team.invite(csrf, organization.id, email, role, locale),
                      () => {
                        setNotice(t("sent", { email: email.trim().toLowerCase() }));
                        setEmail("");
                      },
                    );
                  }}
                >
                  <label className="grid gap-2">
                    <span className="font-medium">{t("email")}</span>
                    <input
                      className="field"
                      type="email"
                      inputMode="email"
                      autoComplete="off"
                      required
                      maxLength={254}
                      value={email}
                      placeholder={t("emailPlaceholder")}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                  {grantable.length > 1 && (
                    <fieldset className="grid gap-2">
                      <legend className="mb-2 font-medium">{t("role")}</legend>
                      {grantable.map((r) => (
                        <label
                          key={r}
                          className="flex items-start gap-3 rounded-md p-3 shadow-[inset_0_0_0_1px_var(--hairline)] has-[:checked]:shadow-[inset_0_0_0_2px_var(--accent)]"
                        >
                          <input
                            type="radio"
                            name="role"
                            className="mt-1 accent-[var(--accent)]"
                            checked={role === r}
                            onChange={() => setRole(r)}
                          />
                          <span>
                            <span className="block font-medium">{p(`role${r}`)}</span>
                            <span className="block text-sm text-fg-muted">{t(`roleHint${r}`)}</span>
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  )}
                  <button className="btn btn-primary" disabled={busy} aria-busy={busyAction === "invite"}>
                    {busyAction === "invite" && <Spinner />}
                    {busyAction === "invite" ? t("sending") : t("send")}
                  </button>
                </form>
              </section>
            )}

            {data.invites.length > 0 && (
              <section className="mt-10">
                <h2 className="text-xl font-semibold">{t("pending")}</h2>
                <ul className="mt-4 divide-y divide-hairline rounded-lg bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
                  {data.invites.map((invite) => (
                    <li key={invite.id} className="row-in flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <div className="min-w-0">
                        <p className="font-semibold [overflow-wrap:anywhere]">{invite.email}</p>
                        <p className="text-sm text-fg-muted">
                          {p(`role${invite.role}`)} ·{" "}
                          {t("expires", {
                            date: new Date(invite.expiresAt).toLocaleDateString(locale, {
                              day: "numeric",
                              month: "short",
                            }),
                          })}
                        </p>
                      </div>
                      {canGrant(mine, invite.role) && (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
                          disabled={busy}
                          aria-busy={busyAction === `revoke-${invite.id}`}
                          onClick={() => run(`revoke-${invite.id}`, () => team.revoke(csrf, invite.id))}
                        >
                          {busyAction === `revoke-${invite.id}` && <Spinner className="size-3.5" />}
                          {t("cancelInvite")}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className="mt-12 border-t border-hairline pt-6">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-danger"
                disabled={busy}
                aria-busy={busyAction === "leave"}
                onClick={() => {
                  const me = data.members.find((m) => m.you);
                  if (me && window.confirm(t("leaveConfirm", { organization: organization.name })))
                    run(
                      "leave",
                      () => team.remove(csrf, organization.id, me.accountId),
                      () => router.replace("/app"),
                    );
                }}
              >
                {busyAction === "leave" && <Spinner className="size-3.5" />}
                {t("leave")}
              </button>
            </p>
          </>
        )}
      </main>
    </>
  );
}
