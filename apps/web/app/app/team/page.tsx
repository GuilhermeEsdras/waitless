"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { TeamSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
import { Initials } from "@/components/team/Initials";
import { AnimatedItem, AnimatedList } from "@/components/ui/AnimatedList";
import { useConfirm } from "@/components/ui/Confirm";
import { ArrowLeftIcon, SignOutIcon, UserMinusIcon, XIcon } from "@/components/ui/icons";
import { Select } from "@/components/ui/Select";
import { Tooltip } from "@/components/ui/Tooltip";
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
  const confirm = useConfirm();
  const [session, setSession] = useState<Session>();
  const [organization, setOrganization] = useState<Organization>();
  const [data, setData] = useState<Team>();
  const [error, setError] = useState<unknown>();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("STAFF");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busy = busyAction !== null;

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

  async function run(key: string, action: () => Promise<unknown>, done?: string, after?: () => void) {
    setBusyAction(key);
    setError(undefined);
    try {
      await action();
      if (done) toast.success(done);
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
      <main className="mx-auto w-full max-w-5xl px-5 pb-24">
        <Link
          href="/app"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg"
        >
          <ArrowLeftIcon size={16} />
          {t("back")}
        </Link>
        <h1 className="mt-2 text-[clamp(2rem,7vw,3rem)] leading-[1.05] font-semibold tracking-[-0.035em]">
          {t("title")}
        </h1>
        {organization && <p className="mt-1 text-fg-muted">{organization.name}</p>}
        <p className="mt-3 max-w-xl text-fg-muted">{t("lead")}</p>
        <ErrorNote error={error} />
        {!data && !error && <TeamSkeleton label={tc("loading")} />}

        {data && organization && mine && (
          <>
            <div className="mt-8 grid grid-cols-1 items-start gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_23rem]">
              <div className="grid min-w-0 gap-10">
                <section aria-labelledby="members-title">
                  <h2 id="members-title" className="sr-only">
                    {t("members")}
                  </h2>
                  <AnimatedList className="panel divide-y divide-hairline">
                    {data.members.map((member) => {
                      const label = member.name ?? member.email;
                      const manageable = !member.you && mine !== "STAFF" && canGrant(mine, member.role);
                      return (
                        <AnimatedItem
                          key={member.accountId}
                          className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-4 pr-3 pl-5"
                        >
                          <Initials name={label} />
                          <div className="min-w-0">
                            <p className="font-semibold [overflow-wrap:anywhere]">
                              {label} {member.you && <span className="font-normal text-fg-muted">({t("you")})</span>}
                            </p>
                            {member.name && (
                              <p className="text-sm [overflow-wrap:anywhere] text-fg-muted">{member.email}</p>
                            )}
                          </div>
                          <div className="col-start-2 flex items-center gap-1 sm:col-start-3">
                            {mine === "OWNER" && !member.you ? (
                              <Select
                                label={`${t("role")}: ${label}`}
                                hideLabel
                                className="min-h-11 w-36"
                                value={member.role}
                                disabled={busy}
                                options={ROLES.map((r) => ({ value: r, label: p(`role${r}`) }))}
                                onChange={(next) =>
                                  run(
                                    `role-${member.accountId}`,
                                    () => team.changeRole(csrf, organization.id, member.accountId, next),
                                    t("roleChanged", { name: label }),
                                  )
                                }
                              />
                            ) : (
                              <span className="pr-2 text-sm text-fg-muted">{p(`role${member.role}`)}</span>
                            )}
                            {manageable && (
                              <Tooltip label={t("remove")}>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  data-danger
                                  aria-label={t("removeMember", { name: label })}
                                  disabled={busy}
                                  aria-busy={busyAction === `remove-${member.accountId}`}
                                  onClick={async () => {
                                    const yes = await confirm({
                                      title: t("removeTitle", { name: label }),
                                      body: t("removeBody"),
                                      action: t("remove"),
                                      danger: true,
                                    });
                                    if (yes)
                                      await run(
                                        `remove-${member.accountId}`,
                                        () => team.remove(csrf, organization.id, member.accountId),
                                        t("removed", { name: label }),
                                      );
                                  }}
                                >
                                  {busyAction === `remove-${member.accountId}` ? (
                                    <Spinner className="size-4" />
                                  ) : (
                                    <UserMinusIcon size={20} />
                                  )}
                                </button>
                              </Tooltip>
                            )}
                          </div>
                        </AnimatedItem>
                      );
                    })}
                  </AnimatedList>
                </section>

                {data.invites.length > 0 && (
                  <section aria-labelledby="pending-title">
                    <h2 id="pending-title" className="text-xl font-semibold tracking-[-0.02em]">
                      {t("pending")}
                    </h2>
                    <AnimatedList className="mt-4 divide-y divide-hairline border-y border-dashed border-fg-muted/50">
                      {data.invites.map((invite) => (
                        <AnimatedItem
                          key={invite.id}
                          className="flex items-center justify-between gap-3 py-3 pr-3 pl-5"
                        >
                          <div className="min-w-0">
                            <p className="font-medium [overflow-wrap:anywhere]">{invite.email}</p>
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
                            <Tooltip label={t("cancelInvite")}>
                              <button
                                type="button"
                                className="icon-btn"
                                data-danger
                                aria-label={t("cancelInviteTo", { email: invite.email })}
                                disabled={busy}
                                aria-busy={busyAction === `revoke-${invite.id}`}
                                onClick={() =>
                                  run(
                                    `revoke-${invite.id}`,
                                    () => team.revoke(csrf, invite.id),
                                    t("inviteCancelled", { email: invite.email }),
                                  )
                                }
                              >
                                {busyAction === `revoke-${invite.id}` ? (
                                  <Spinner className="size-4" />
                                ) : (
                                  <XIcon size={20} />
                                )}
                              </button>
                            </Tooltip>
                          )}
                        </AnimatedItem>
                      ))}
                    </AnimatedList>
                  </section>
                )}
              </div>

              {grantable.length > 0 && (
                <section aria-labelledby="invite-title" className="panel p-6 lg:sticky lg:top-6">
                  <h2 id="invite-title" className="text-xl font-semibold tracking-[-0.02em]">
                    {t("inviteTitle")}
                  </h2>
                  <p className="mt-1 text-sm text-fg-muted">{t("inviteLead")}</p>
                  <form
                    className="mt-5 grid gap-5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run(
                        "invite",
                        () => team.invite(csrf, organization.id, email, role, locale),
                        t("sent", { email: email.trim().toLowerCase() }),
                        () => setEmail(""),
                      );
                    }}
                  >
                    <label className="grid gap-1.5">
                      <span className="text-sm font-medium">{t("email")}</span>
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
                      <fieldset>
                        <legend className="mb-1 text-sm font-medium">{t("role")}</legend>
                        <div className="divide-y divide-hairline">
                          {grantable.map((r) => (
                            <label key={r} className="choice">
                              <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} />
                              <span>
                                <span className="block font-medium">{p(`role${r}`)}</span>
                                <span className="block text-sm text-fg-muted">{t(`roleHint${r}`)}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    <button className="btn btn-primary" disabled={busy} aria-busy={busyAction === "invite"}>
                      {busyAction === "invite" && <Spinner />}
                      {busyAction === "invite" ? t("sending") : t("send")}
                    </button>
                  </form>
                </section>
              )}
            </div>

            <p className="mt-12 border-t border-hairline pt-4">
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fg-muted hover:text-danger"
                disabled={busy}
                aria-busy={busyAction === "leave"}
                onClick={async () => {
                  const me = data.members.find((member) => member.you);
                  if (!me) return;
                  const yes = await confirm({
                    title: t("leaveTitle", { organization: organization.name }),
                    body: t("leaveBody"),
                    action: t("leaveAction"),
                    danger: true,
                  });
                  if (yes)
                    await run(
                      "leave",
                      () => team.remove(csrf, organization.id, me.accountId),
                      undefined,
                      () => router.replace("/app"),
                    );
                }}
              >
                {busyAction === "leave" ? <Spinner className="size-4" /> : <SignOutIcon size={16} />}
                {t("leave")}
              </button>
            </p>
          </>
        )}
      </main>
    </>
  );
}
