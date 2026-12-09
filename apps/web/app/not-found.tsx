import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { Ticket } from "@/components/Ticket";

/** Branded 404 page built around Waitless's signature perforated ticket. */
export default async function NotFound() {
  const t = await getTranslations("errorsPage");

  return (
    <>
      <Header />
      <main className="relative isolate mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-xl flex-col items-center justify-center px-5 pb-20 pt-8 text-center">
        <div className="aurora opacity-60" aria-hidden />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />

        <div className="relative w-full max-w-xs">
          <Ticket
            number="404"
            state="waiting"
            top={t("notFoundEyebrow")}
            bottom={<span className="stamp text-xs">{t("notFoundStamp")}</span>}
          />
        </div>

        <h1 className="mt-8 text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
          {t("notFoundTitle")}
        </h1>
        <p className="mt-3 max-w-[44ch] text-fg-muted">{t("notFoundBody")}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            {t("backHome")} <span className="arrow" aria-hidden>→</span>
          </Link>
          <Link href="/app" className="btn btn-quiet">
            {t("goPlaces")}
          </Link>
          <Link href="/new" className="btn btn-quiet">
            {t("createQueue")}
          </Link>
        </div>
      </main>
    </>
  );
}
