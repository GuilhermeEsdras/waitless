import Link from "next/link";
import { AccountLink } from "./AccountLink";
import { HeaderShell } from "./HeaderShell";
import { Wordmark } from "./Mark";
import { LanguageSwitch } from "./LanguageSwitch";

// Customers never need an account (join and ticket pages pass account={false}).
export function Header({ right, account = true }: { right?: React.ReactNode; account?: boolean }) {
  return (
    <HeaderShell>
      <div className="site-header-bar mx-auto flex w-full max-w-5xl items-center justify-between rounded-[var(--radius-pill)] py-2 pl-4 pr-3">
        <Link href="/" className="rounded-md" aria-label="Waitless">
          <Wordmark animated />
        </Link>
        <div className="flex items-center gap-3">
          {right}
          {account && <AccountLink />}
          <LanguageSwitch />
        </div>
      </div>
    </HeaderShell>
  );
}
