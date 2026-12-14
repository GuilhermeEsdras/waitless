"use client";

import { createTranslator, useLocale, useTranslations } from "next-intl";
import { useParams, useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { ArrowLeftIcon } from "@/components/atoms/icons";
import { Mark, Wordmark } from "@/components/atoms/Mark";
import { ErrorNote } from "@/components/molecules/ErrorNote";
import { type Option, Select } from "@/components/molecules/Select";
import { PosterSkeleton } from "@/components/templates/PageSkeletons";
import { api, type QueueCard } from "@/lib/api";
import { appUrl } from "@/lib/storage";
import en from "@/messages/en.json";
import ptBR from "@/messages/pt-BR.json";

type Language = "en" | "pt-BR";
type Paper = "a4" | "letter";

const POSTER_MESSAGES = { en: { poster: en.poster }, "pt-BR": { poster: ptBR.poster } };
const PAPER = { a4: { width: "210mm", height: "297mm" }, letter: { width: "8.5in", height: "11in" } };
// Countries that print on Letter; everyone else uses A4.
const LETTER_REGIONS = new Set(["US", "CA", "MX", "PH", "CL", "CO", "VE", "GT", "CR", "PA", "DO", "PR"]);

/**
 * A printable QR poster for one queue, in the queue's language (the location's), not the reader's.
 * The controls speak the person printing; the sheet speaks the people in line.
 */
// Each language is written in its own name, so it reads the same in any interface language.
const LANGUAGES: Option<Language>[] = [
  { value: "en", label: "English" },
  { value: "pt-BR", label: "Português" },
];

export default function PosterPage() {
  const { code } = useParams<{ code: string }>();
  const t = useTranslations("poster");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [card, setCard] = useState<QueueCard>();
  const [error, setError] = useState<unknown>();
  const [language, setLanguage] = useState<Language>();
  const [paper, setPaper] = useState<Paper>("a4");
  const [joinUrl, setJoinUrl] = useState("");

  useEffect(() => {
    const region = new Intl.Locale(navigator.language).maximize().region ?? "";
    setPaper(LETTER_REGIONS.has(region) ? "letter" : "a4");
    setJoinUrl(appUrl(`/join/${code.toUpperCase()}`));
    api.card(code).then((c) => {
      setCard(c);
      // A queue from /new has no location yet: the poster follows whoever prints it.
      setLanguage((c.language as Language | null) ?? (locale as Language));
    }, setError);
  }, [code, locale]);

  const p = useMemo(
    () =>
      language
        ? createTranslator({ locale: language, messages: POSTER_MESSAGES[language], namespace: "poster" })
        : undefined,
    [language],
  );
  const size = PAPER[paper];

  return (
    <>
      {/* The browser's print dialog picks this paper size by default. */}
      <style>{`@page { size: ${size.width} ${size.height}; margin: 0; }`}</style>
      <div className="no-print mx-auto flex max-w-3xl flex-wrap items-end justify-between gap-4 px-5 pt-6 pb-6">
        <div className="min-w-0">
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg"
            onClick={() => router.back()}
          >
            <ArrowLeftIcon size={16} />
            {t("back")}
          </button>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">{t("title")}</h1>
          {card && <p className="mt-1 [overflow-wrap:anywhere] text-fg-muted">{t("lead", { queue: card.name })}</p>}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Select
            label={t("language")}
            className="min-h-11 w-40"
            value={language ?? "en"}
            options={LANGUAGES}
            onChange={setLanguage}
          />
          <Select
            label={t("paper")}
            className="min-h-11 w-28"
            value={paper}
            options={[
              { value: "a4", label: t("a4") },
              { value: "letter", label: t("letter") },
            ]}
            onChange={setPaper}
          />
          <Button size="sm" disabled={!card} onClick={() => window.print()}>
            {t("print")}
          </Button>
        </div>
        <p className="w-full text-sm text-fg-muted">{t("tip")}</p>
        <div className="w-full">
          <ErrorNote error={error} />
        </div>
      </div>

      {!card && !error && <PosterSkeleton label={tc("loading")} />}

      {card && p && joinUrl && (
        <div className="overflow-x-auto px-5 pb-16 print:p-0">
          <article
            lang={language}
            className="poster-sheet mx-auto flex flex-col bg-white text-ink shadow-[var(--shadow-ticket)] print:shadow-none"
            style={{ width: size.width, height: size.height, padding: "16mm 16mm 12mm" }}
          >
            <header className="flex items-start justify-between gap-[8mm]">
              <p className="text-[15pt] leading-tight font-semibold [overflow-wrap:anywhere]">{card.placeName}</p>
              <Mark className="size-[14mm] shrink-0 text-ink" label="" />
            </header>

            <h2 className="mt-[10mm] font-display text-[34pt] leading-[1.02] font-bold tracking-[-0.03em]">
              {p("headline")}
            </h2>

            <div className="mt-[10mm] flex flex-1 flex-col items-center justify-center text-center">
              <p className="inline-flex max-w-full items-center gap-[3mm] text-[20pt] leading-tight font-semibold">
                <span className="grid size-[11mm] shrink-0 place-items-center rounded-full bg-cobalt font-display text-[16pt] text-white">
                  {card.prefix}
                </span>
                <span className="[overflow-wrap:anywhere]">{card.name}</span>
              </p>
              <div className="mt-[7mm] rounded-[6mm] p-[5mm] shadow-[inset_0_0_0_0.6mm_var(--color-ink)]">
                <QRCodeSVG
                  title={p("qrCode", { queue: card.name })}
                  value={joinUrl}
                  size={512}
                  marginSize={0}
                  level="M"
                  style={{ width: "92mm", height: "92mm" }}
                />
              </div>
              <p className="mt-[6mm] text-[18pt] font-semibold">{p("scan")}</p>
              <p className="mt-[5mm] text-[10.5pt] text-graphite">{p("noCamera")}</p>
              <p className="mt-[1mm] font-mono text-[12pt] [overflow-wrap:anywhere]">
                {joinUrl.replace(/^https?:\/\//, "").replace(/[A-Z2-9]{6}$/, "")}
                <strong className="text-[15pt] tracking-[0.12em] text-cobalt">{card.code}</strong>
              </p>
            </div>

            <ol className="mt-[8mm] grid grid-cols-3 gap-[6mm] border-t-[0.4mm] border-fog pt-[6mm]">
              {([1, 2, 3] as const).map((n) => (
                <li key={n}>
                  <p className="font-display text-[22pt] leading-none font-bold text-cobalt">{n}</p>
                  <p className="mt-[2mm] text-[12pt] leading-tight font-semibold">{p(`step${n}Title`)}</p>
                  <p className="mt-[1mm] text-[9.5pt] leading-snug text-graphite">{p(`step${n}`)}</p>
                </li>
              ))}
            </ol>

            <footer className="mt-[6mm] flex items-center justify-center text-ink/60">
              <Wordmark className="scale-75" />
            </footer>
          </article>
        </div>
      )}
    </>
  );
}
