import Link from "next/link";
import { HeaderShell } from "./HeaderShell";
import { Wordmark } from "./Mark";
import { LanguageSwitch } from "./LanguageSwitch";

export function Header({ right }: { right?: React.ReactNode }) {
  return (
    <HeaderShell>
      <div className="site-header-bar mx-auto flex w-full max-w-5xl items-center justify-between rounded-[var(--radius-pill)] py-2 pl-4 pr-3">
        <Link href="/" className="rounded-md" aria-label="Waitless">
          <Wordmark animated />
        </Link>
        <div className="flex items-center gap-3">
          {right}
          <LanguageSwitch />
        </div>
      </div>
    </HeaderShell>
  );
}
