"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { sessionChanged } from "@/components/AccountLink";
import { Header } from "@/components/Header";
import { CompactCardSkeleton } from "@/components/Skeleton";
import { ApiError, auth } from "@/lib/api";

// The email link lands here with its secret in the URL fragment (#token=…), which browsers never
// send to a server. The page hands it to the API once and wipes it from the address bar.
export default function VerifyPage() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [error, setError] = useState<unknown>();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      setError(new ApiError("SIGN_IN_LINK_INVALID"));
      return;
    }
    auth
      .session()
      .then((session) => auth.verifyLink(session.csrfToken, token))
      .then(() => {
        sessionChanged();
        router.replace("/app");
      }, setError);
  }, [router]);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-md px-5 pb-20">
        {error ? (
          <>
            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]">{t("title")}</h1>
            <div className="mt-6">
              <ErrorNote error={error} />
            </div>
            <Link href="/signin" className="btn btn-primary mt-8">
              {t("newLink")}{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
            </Link>
          </>
        ) : (
          <>
            <p className="mt-10 text-fg-muted" aria-live="polite">
              {t("verifying")}
            </p>
            <CompactCardSkeleton label={t("verifying")} />
          </>
        )}
      </main>
    </>
  );
}
