"use client";

import { useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/components/atoms/Button";
import { Ticket } from "@/components/molecules/Ticket";
import { Header } from "@/components/organisms/site/Header";

/** Segment-level 500 error boundary using Waitless's signature perforated ticket. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errorsPage");

  return (
    <>
      <Header />
      <main className="relative isolate mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-xl flex-col items-center justify-center px-5 pt-8 pb-20 text-center">
        <div className="error-backdrop" aria-hidden />

        <div className="ticket-pile w-full max-w-[17rem]">
          <Ticket
            number="500"
            state="noShow"
            top={t("errorEyebrow")}
            bottom={<span className="stamp mx-auto text-xs text-danger">{t("errorStamp")}</span>}
          />
        </div>

        <h1 className="mt-12 text-[clamp(1.75rem,4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em]">
          {t("errorTitle")}
        </h1>
        <p className="mt-3 max-w-[44ch] text-fg-muted">{t("errorBody")}</p>

        {error.digest && (
          <p className="mt-3 font-mono text-xs text-fg-muted">{t("reference", { digest: error.digest })}</p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={reset}>{t("retry")}</Button>
          <ButtonLink href="/" variant="quiet">
            {t("backHome")}
          </ButtonLink>
        </div>
      </main>
    </>
  );
}
