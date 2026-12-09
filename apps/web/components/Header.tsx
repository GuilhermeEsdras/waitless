import Link from "next/link";
import { useTranslations } from "next-intl";
import { HeaderShell } from "./HeaderShell";
import { Wordmark } from "./Mark";
import { LanguageSwitch } from "./LanguageSwitch";

export function Header({ right }: { right?: React.ReactNode }) {
  const t = useTranslations("auth");
  return (
    <HeaderShell>
      <div className="site-header-bar mx-auto flex w-full max-w-5xl items-center justify-between rounded-[var(--radius-pill)] py-2 pl-4 pr-3">
        <Link href="/" className="rounded-md" aria-label="Waitless">
          <Wordmark animated />
        </Link>
        <div className="flex items-center gap-3">
          {right}
          <Link href="/signin" className="rounded-md text-sm font-medium text-fg-muted hover:text-fg">
            {t("headerSignIn")}
          </Link>
          <LanguageSwitch />
        </div>
      </div>
    </HeaderShell>
  );
}
