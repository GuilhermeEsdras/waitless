import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/atoms/Button";
import { CodeEntry } from "@/components/molecules/CodeEntry";
import { Ticket } from "@/components/molecules/Ticket";
import { Header } from "@/components/organisms/site/Header";

/** Branded 404 page built around Waitless's signature perforated ticket. */
export default async function NotFound() {
  const t = await getTranslations("errorsPage");

  return (
    <>
      <Header />
      <main className="relative isolate mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-xl flex-col items-center justify-center px-5 pt-8 pb-20 text-center">
        <div className="error-backdrop" aria-hidden />

        <div className="ticket-pile w-full max-w-[17rem]">
          <Ticket
            number="404"
            state="waiting"
            top={t("notFoundEyebrow")}
            bottom={<span className="stamp mx-auto text-xs">{t("notFoundStamp")}</span>}
          />
        </div>

        <h1 className="mt-12 text-[clamp(1.75rem,4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em]">
          {t("notFoundTitle")}
        </h1>
        <p className="mt-3 max-w-[44ch] text-fg-muted">{t("notFoundBody")}</p>

        <CodeEntry />

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink href="/" variant="quiet">
            {t("backHome")}
          </ButtonLink>
          <ButtonLink href="/app" variant="quiet">
            {t("goPlaces")}
          </ButtonLink>
        </div>
      </main>
    </>
  );
}
