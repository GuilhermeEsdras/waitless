"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { sessionChanged } from "@/components/AccountLink";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { AccountSkeleton } from "@/components/Skeleton";
import { Spinner } from "@/components/Spinner";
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
    <>
      <Header />
      <main className="mx-auto w-full max-w-md px-5 pb-20">
        <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]">{t("accountTitle")}</h1>
        <ErrorNote error={error} />
        {!session && !error && <AccountSkeleton label={tc("loading")} />}
        {account ? (
          <>
            {account.name && <p className="mt-6 text-xl font-semibold">{account.name}</p>}
            <p className="mt-2 text-fg-muted">{t("signedInAs", { email: account.email })}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/app" className="btn btn-primary">
                {t("headerPlaces")}{" "}
                <span className="arrow" aria-hidden>
                  →
                </span>
              </Link>
              <button
                type="button"
                className="btn btn-quiet"
                disabled={signingOut}
                aria-busy={signingOut}
                onClick={signOut}
              >
                {signingOut && <Spinner />}
                {t("signOut")}
              </button>
            </div>
          </>
        ) : (
          session && (
            <>
              <p className="mt-6 text-fg-muted">{signedOut ? t("signedOut") : t("notSignedIn")}</p>
              <Link href="/signin" className="btn btn-primary mt-8">
                {t("title")}{" "}
                <span className="arrow" aria-hidden>
                  →
                </span>
              </Link>
            </>
          )
        )}
      </main>
    </>
  );
}
