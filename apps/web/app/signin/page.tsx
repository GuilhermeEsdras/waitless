"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { Spinner } from "@/components/Spinner";
import { auth, type Session } from "@/lib/api";

export default function SignInPage() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [session, setSession] = useState<Session>();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [googleFailed, setGoogleFailed] = useState(false);

  useEffect(() => {
    setGoogleFailed(new URLSearchParams(window.location.search).get("error") === "google");
    auth.session().then(setSession, setError);
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;
    setBusy(true);
    setError(undefined);
    try {
      await auth.requestLink(session.csrfToken, email, locale);
      setSentTo(email.trim());
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-md px-5 pb-20">
        {sentTo ? (
          <section aria-live="polite" className="stagger">
            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]" style={{ "--i": 0 } as React.CSSProperties}>
              {t("sentTitle")}
            </h1>
            <p className="mt-3 text-fg-muted" style={{ "--i": 1 } as React.CSSProperties}>
              {t("sentBody", { email: sentTo })}
            </p>
            <p className="mt-3 text-sm text-fg-muted" style={{ "--i": 2 } as React.CSSProperties}>
              {t("sentHint")}
            </p>
            <button
              type="button"
              className="btn btn-quiet mt-8"
              style={{ "--i": 3 } as React.CSSProperties}
              onClick={() => setSentTo(undefined)}
            >
              {t("otherEmail")}
            </button>
          </section>
        ) : (
          <div className="stagger">
            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]" style={{ "--i": 0 } as React.CSSProperties}>
              {t("title")}
            </h1>
            <p className="mt-3 text-fg-muted" style={{ "--i": 1 } as React.CSSProperties}>
              {t("lead")}
            </p>
            {session?.account && (
              <p className="mt-6 text-sm">
                <Link href="/app" className="font-semibold text-accent underline underline-offset-4">
                  {t("signedInAs", { email: session.account.email })}
                </Link>
              </p>
            )}
            <form onSubmit={submit} className="mt-8 grid gap-5" style={{ "--i": 2 } as React.CSSProperties}>
              <label className="grid gap-2">
                <span className="font-medium">{t("email")}</span>
                <input
                  className="field"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  maxLength={254}
                  value={email}
                  placeholder={t("emailPlaceholder")}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              {googleFailed && (
                <p role="alert" className="text-sm text-danger">
                  {t("googleError")}
                </p>
              )}
              <ErrorNote error={error} />
              <button className="btn btn-primary" disabled={busy || !session} aria-busy={busy}>
                {busy && <Spinner />}
                {busy ? t("sending") : t("send")}{" "}
                {!busy && (
                  <span className="arrow" aria-hidden>
                    →
                  </span>
                )}
              </button>
            </form>
            {session?.google && (
              <div style={{ "--i": 3 } as React.CSSProperties}>
                <p className="my-5 text-center text-sm text-fg-muted">{t("or")}</p>
                <a href={auth.googleUrl} className="btn btn-quiet w-full">
                  {t("google")}
                </a>
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}
