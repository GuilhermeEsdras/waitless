import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CodeEntry } from "@/components/CodeEntry";
import { Header } from "@/components/Header";
import { Ticket } from "@/components/Ticket";

/** Branded 404 page built around Waitless's signature perforated ticket. */
export default async function NotFound() {
  const t = await getTranslations("errorsPage");

  return (
    <>
      <Header />
      <main className="relative isolate mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-xl flex-col items-center justify-center px-5 pb-20 pt-8 text-center">
        <div className="error-backdrop" aria-hidden />

        <div className="ticket-pile w-full max-w-[17rem]">
          <Ticket
            number="404"
            state="waiting"
            top={t("notFoundEyebrow")}
            bottom={<span className="stamp mx-auto text-xs">{t("notFoundStamp")}</span>}
          />
        </div>

        <h1 className="mt-12 text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
          {t("notFoundTitle")}
        </h1>
        <p className="mt-3 max-w-[44ch] text-fg-muted">{t("notFoundBody")}</p>

        <CodeEntry />

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn btn-quiet">
            {t("backHome")}
          </Link>
          <Link href="/app" className="btn btn-quiet">
            {t("goPlaces")}
          </Link>
        </div>
      </main>
    </>
  );
}
