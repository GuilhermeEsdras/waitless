"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/atoms/Button";
import { Wordmark } from "@/components/atoms/Mark";
import { setThemePref, useTheme, type ThemePref } from "@/lib/theme";
import { useSession } from "@/lib/useSession";
import { scrollToSection, type Section } from "./SectionNav";

const GITHUB = "https://github.com/GuilhermeEsdras/waitless";

/**
 * The site menu: a native modal <dialog> (focus trap, Escape and an inert page for free) that
 * prints down from the header like a ticket. Each link is a numbered ticket; the ticket on the
 * right shows the one under the pointer. Opening it tells the landing scene to gather the dots.
 */
export function SiteMenu({ sections }: { sections?: Section[] }) {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const home = useTranslations("home");
  const display = useTranslations("display");
  const locale = useLocale();
  const router = useRouter();
  const { pref } = useTheme();
  const { session } = useSession();
  const th = useTranslations("homeHub");
  const dialog = useRef<HTMLDialogElement>(null);
  const [focus, setFocus] = useState(0);
  const account = session?.account;

  const items = [
    { href: "/", label: t("home"), body: t("homeBody") },
    { href: "/for", label: t("useCases"), body: t("useCasesBody") },
    { href: "/join/DEMO42", label: home("tryDemo"), body: t("demoBody") },
    { href: "/new", label: home("create"), body: t("createBody") },
    { href: "/docs", label: t("engineering"), body: t("engineeringBody") },
    { href: "/status", label: t("status"), body: t("statusBody") },
    { href: "/app", label: t("places"), body: t("placesBody") },
    { href: GITHUB, label: t("source"), body: t("sourceBody"), external: true },
  ];
  const number = (i: number) => `A${String(i + 1).padStart(2, "0")}`;

  const open = () => {
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  const goTo = (id: string) => {
    close();
    requestAnimationFrame(() => scrollToSection(id));
  };
  const setLocale = (next: string) => {
    document.cookie = `WAITLESS_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  const pick = (choice: ThemePref, e: React.MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setThemePref(choice, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  const segment =
    "min-h-10 rounded-full px-4 text-sm font-medium transition-colors aria-pressed:bg-fg aria-pressed:text-bg";
  return (
    <>
      <button
        type="button"
        className="menu-button btn btn-quiet min-h-10 gap-3 px-4 text-sm"
        aria-haspopup="dialog"
        onClick={open}
      >
        {t("open")}
        <span className="menu-lines" aria-hidden>
          <span />
          <span />
        </span>
      </button>

      <dialog ref={dialog} className="site-menu" aria-label={t("label")}>
        <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-3 pt-3 pb-8">
          <div className="flex items-center justify-between py-2 pr-3 pl-4">
            <Link href="/" onClick={close} className="rounded-md" aria-label="Waitless">
              <Wordmark />
            </Link>
            <Button variant="quiet" className="min-h-10 gap-3 px-4 text-sm" onClick={close} autoFocus>
              {t("close")}
              <span className="menu-lines is-close" aria-hidden>
                <span />
                <span />
              </span>
            </Button>
          </div>

          <div className="grid flex-1 items-center gap-10 px-2 py-8 md:grid-cols-[1.35fr_0.65fr]">
            <ol className="menu-links">
              {items.map((item, i) => {
                const body = (
                  <>
                    <span className="menu-num">{number(i)}</span>
                    <span className="menu-label">{item.label}</span>
                    <span className="menu-arrow" aria-hidden>
                      {item.external ? "↗" : "→"}
                    </span>
                  </>
                );
                const events = { onMouseEnter: () => setFocus(i), onFocus: () => setFocus(i) };
                return (
                  <li key={item.href} style={{ "--i": i } as React.CSSProperties}>
                    <span className="menu-row">
                      {item.external ? (
                        <a href={item.href} className="menu-link" {...events}>
                          {body}
                        </a>
                      ) : (
                        <Link href={item.href} className="menu-link" onClick={close} {...events}>
                          {body}
                        </Link>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>

            <aside className="menu-ticket hidden md:block" aria-hidden>
              <div className="ticket px-7 pt-6 pb-7">
                <p className="font-mono text-xs tracking-[0.18em] text-fg-muted uppercase">{display("nowServing")}</p>
                <div key={focus} className="ticket-number roll-in mt-3 text-[5.5rem]">
                  {number(focus)}
                </div>
                <div className="ticket-perf my-5" />
                <p key={`b${focus}`} className="roll-in text-fg-muted">
                  {items[focus].body}
                </p>
              </div>
            </aside>
          </div>

          {sections && (
            <nav aria-label={t("sections")} className="menu-fade px-2 pb-6">
              <p className="font-mono text-xs tracking-[0.18em] text-fg-muted uppercase">{t("sections")}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {sections.map((s) => (
                  <li key={s.id}>
                    <Button variant="quiet" className="min-h-10 px-4 text-sm" onClick={() => goTo(s.id)}>
                      {s.label}
                    </Button>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="menu-fade flex flex-wrap items-center justify-between gap-4 border-t border-hairline px-2 py-5">
            {account ? (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-2 font-medium text-fg">
                  <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
                  {th("menuSignedIn", { email: account.email })}
                </span>
                <Link
                  href="/app/team"
                  onClick={close}
                  className="text-fg-muted underline underline-offset-4 hover:text-fg"
                >
                  {th("menuTeam")}
                </Link>
                <Link
                  href="/account"
                  onClick={close}
                  className="text-fg-muted underline underline-offset-4 hover:text-fg"
                >
                  {th("menuAccount")}
                </Link>
                {account.admin && (
                  <Link
                    href="/admin"
                    onClick={close}
                    className="font-semibold text-accent underline underline-offset-4"
                  >
                    {th("menuAdmin")}
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 text-sm">
                <ButtonLink href="/signin" onClick={close} variant="quiet" className="min-h-10 px-4 text-sm">
                  {th("menuSignIn")} →
                </ButtonLink>
              </div>
            )}
          </div>

          <div className="menu-fade flex flex-wrap items-end justify-between gap-6 border-t border-hairline px-2 pt-6">
            <fieldset>
              <legend className="font-mono text-xs tracking-[0.18em] text-fg-muted uppercase">{tc("theme")}</legend>
              <div className="mt-3 flex gap-1 rounded-full p-1 shadow-[inset_0_0_0_1px_var(--hairline)]">
                {(["system", "light", "dark"] as const).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className={segment}
                    aria-pressed={pref === choice}
                    onClick={(e) => pick(choice, e)}
                  >
                    {tc(`theme${choice[0].toUpperCase()}${choice.slice(1)}` as "themeSystem")}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="font-mono text-xs tracking-[0.18em] text-fg-muted uppercase">
                {tc("languageLabel")}
              </legend>
              <div className="mt-3 flex gap-1 rounded-full p-1 shadow-[inset_0_0_0_1px_var(--hairline)]">
                {[
                  ["en", "English"],
                  ["pt-BR", "Português"],
                ].map(([code, name]) => (
                  <button
                    key={code}
                    type="button"
                    lang={code}
                    className={segment}
                    aria-pressed={locale === code}
                    onClick={() => setLocale(code)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      </dialog>
    </>
  );
}
