"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/atoms/Button";
import { sessionChanged } from "@/components/molecules/AccountLink";
import { ErrorNote } from "@/components/molecules/ErrorNote";
import { PageShell } from "@/components/templates/PageShell";
import { AccountSkeleton } from "@/components/templates/PageSkeletons";
import { auth, type Session } from "@/lib/api";

export default function AccountPage() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const [session, setSession] = useState<Session>();
  const [signedOut, setSignedOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    auth.session().then(setSession, setError);
  }, []);

  async function signOut() {
    if (!session) return;
    setSigningOut(true);
    setError(undefined);
    try {
      await auth.signOut(session.csrfToken);
      setSignedOut(true);
      sessionChanged();
      setSession(await auth.session());
    } catch (e) {
      setError(e);
    } finally {
      setSigningOut(false);
    }
  }

  const account = session?.account;
  return (
    <PageShell width="phone">
      <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]">{t("accountTitle")}</h1>
      <ErrorNote error={error} />
      {!session && !error && <AccountSkeleton label={tc("loading")} />}
      {account ? (
        <>
          {account.name && <p className="mt-6 text-xl font-semibold">{account.name}</p>}
          <p className="mt-2 text-fg-muted">{t("signedInAs", { email: account.email })}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/app">
              {t("headerPlaces")}{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
            </ButtonLink>
            <Button variant="quiet" busy={signingOut} onClick={signOut}>
              {t("signOut")}
            </Button>
          </div>
        </>
      ) : (
        session && (
          <>
            <p className="mt-6 text-fg-muted">{signedOut ? t("signedOut") : t("notSignedIn")}</p>
            <ButtonLink href="/signin" className="mt-8">
              {t("title")}{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
            </ButtonLink>
          </>
        )
      )}
    </PageShell>
  );
}
