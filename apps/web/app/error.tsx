"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Header } from "@/components/Header";
import { Ticket } from "@/components/Ticket";

/** Segment-level 500 error boundary using Waitless's signature perforated ticket. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errorsPage");

  return (
    <>
      <Header />
      <main className="relative isolate mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-xl flex-col items-center justify-center px-5 pb-20 pt-8 text-center">
        <div className="error-backdrop" aria-hidden />

        <div className="ticket-pile w-full max-w-[17rem]">
          <Ticket
            number="500"
            state="noShow"
            top={t("errorEyebrow")}
            bottom={<span className="stamp mx-auto text-xs text-danger">{t("errorStamp")}</span>}
          />
        </div>

        <h1 className="mt-12 text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
          {t("errorTitle")}
        </h1>
        <p className="mt-3 max-w-[44ch] text-fg-muted">{t("errorBody")}</p>

        {error.digest && (
          <p className="mt-3 font-mono text-xs text-fg-muted">
            {t("reference", { digest: error.digest })}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            {t("retry")}
          </button>
          <Link href="/" className="btn btn-quiet">
            {t("backHome")}
          </Link>
        </div>
      </main>
    </>
  );
}
