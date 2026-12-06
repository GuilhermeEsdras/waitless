import Link from "next/link";
import { Wordmark } from "./Mark";
import { LanguageSwitch } from "./LanguageSwitch";

export function Header({ right }: { right?: React.ReactNode }) {
  return (
    <header className="no-print mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4">
      <Link href="/" className="rounded-md" aria-label="Waitless">
        <Wordmark />
      </Link>
      <div className="flex items-center gap-3">
        {right}
        <LanguageSwitch />
      </div>
    </header>
  );
}
