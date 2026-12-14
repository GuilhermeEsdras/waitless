import { useTranslations } from "next-intl";
import Link from "next/link";
import { LanguageSwitch } from "@/components/atoms/LanguageSwitch";
import { Wordmark } from "@/components/atoms/Mark";
import { ThemeToggle } from "@/components/atoms/ThemeToggle";
import { AccountLink } from "@/components/molecules/AccountLink";
import { ActiveTicketPill } from "./ActiveTicketDock";
import { HeaderShell } from "./HeaderShell";
import { SectionNav, type Section } from "./SectionNav";
import { SiteMenu } from "./SiteMenu";

type Props = {
  right?: React.ReactNode;
  /** Customers never need an account (join and ticket pages pass false). */
  account?: boolean;
  /** The full menu; customer pages keep only the theme and language switches. */
  menu?: boolean;
  /** Landing sections: shown in the bar on wide screens and in the menu, with a scroll gauge. */
  sections?: Section[];
};

// Plain (not async) so client pages can render it too.
export function Header({ right, account = true, menu = true, sections }: Props) {
  const t = useTranslations("nav");
  return (
    <HeaderShell>
      <div className="site-header-bar relative mx-auto flex w-full max-w-5xl items-center justify-between gap-3 rounded-[var(--radius-pill)] py-2 pr-2 pl-4">
        <Link href="/" className="rounded-md" aria-label="Waitless">
          <Wordmark animated />
        </Link>
        {sections && <SectionNav sections={sections} label={t("sections")} />}
        <div className="flex items-center gap-1 sm:gap-2">
          {right}
          {menu && <ActiveTicketPill />}
          {account && (
            <span className="hidden sm:contents">
              <AccountLink />
            </span>
          )}
          <ThemeToggle />
          <span className={menu ? "hidden sm:contents" : "contents"}>
            <LanguageSwitch />
          </span>
          {menu && <SiteMenu sections={sections} />}
        </div>
        {sections && <span className="scroll-gauge" aria-hidden />}
      </div>
    </HeaderShell>
  );
}
