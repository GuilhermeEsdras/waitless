"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { sessionChanged } from "@/components/molecules/AccountLink";
import { ErrorNote } from "@/components/molecules/ErrorNote";
import { startNavigationProgress } from "@/components/runtime/NavigationProgress";
import { PageShell } from "@/components/templates/PageShell";
import { CompactCardSkeleton } from "@/components/templates/PageSkeletons";
import { ApiError, auth, type InvitePreview, team } from "@/lib/api";
import { currentOrganization } from "@/lib/storage";

// The invite email lands here with its secret in the URL fragment (#token=…), which browsers never
// send to a server. The page shows what the invite is for; "Join" uses it once and signs the person in.
export default function InvitePage() {
  const t = useTranslations("invite");
  const router = useRouter();
  const [token, setToken] = useState<string>();
  const [csrf, setCsrf] = useState<string>();
  const [preview, setPreview] = useState<InvitePreview>();
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const secret = new URLSearchParams(window.location.hash.slice(1)).get("token");
    // Kept in memory only: a reload asks for the link again rather than leaving it in history.
    window.history.replaceState(null, "", window.location.pathname);
    if (!secret) {
      setError(new ApiError("INVITE_INVALID"));
      return;
    }
    setToken(secret);
    auth
      .session()
      .then((session) => {
        setCsrf(session.csrfToken);
        return team.preview(session.csrfToken, secret);
      })
      .then(setPreview, setError);
  }, []);

  async function join() {
    if (!token || !csrf) return;
    setBusy(true);
    try {
      const accepted = await team.accept(csrf, token);
      currentOrganization.set(accepted.organizationId);
      sessionChanged();
      startNavigationProgress();
      router.replace("/app");
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  const invalid = error instanceof ApiError && error.code === "INVITE_INVALID";
  return (
    <PageShell width="phone">
      {invalid ? (
        <>
          <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]">{t("invalidTitle")}</h1>
          <p className="mt-3 text-fg-muted">{t("invalidBody")}</p>
        </>
      ) : preview ? (
        <div className="stagger">
          <h1
            className="mt-6 text-4xl font-semibold tracking-[-0.03em] [overflow-wrap:anywhere]"
            style={{ "--i": 0 } as React.CSSProperties}
          >
            {t("title", { organization: preview.organizationName })}
          </h1>
          <p className="mt-3 text-lg" style={{ "--i": 1 } as React.CSSProperties}>
            {preview.invitedBy
              ? t("invitedBy", { name: preview.invitedBy, role: preview.role })
              : t("invited", { role: preview.role })}
          </p>
          <p className="mt-2 [overflow-wrap:anywhere] text-fg-muted" style={{ "--i": 2 } as React.CSSProperties}>
            {t("signedInAs", { email: preview.email })}
          </p>
          <div className="mt-6">
            <ErrorNote error={error} />
          </div>
          <Button className="mt-4 w-full" busy={busy} onClick={join} style={{ "--i": 3 } as React.CSSProperties}>
            {busy ? t("joining") : t("join")}{" "}
            {!busy && (
              <span className="arrow" aria-hidden>
                →
              </span>
            )}
          </Button>
        </div>
      ) : error ? (
        <div className="mt-6">
          <ErrorNote error={error} />
        </div>
      ) : (
        <>
          <p className="mt-10 text-fg-muted" aria-live="polite">
            {t("checking")}
          </p>
          <CompactCardSkeleton label={t("checking")} />
        </>
      )}
    </PageShell>
  );
}
