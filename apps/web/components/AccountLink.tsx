"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { sessionChanged, useSession } from "@/lib/useSession";

export { sessionChanged };

export function AccountLink() {
  const t = useTranslations("auth");
  const th = useTranslations("homeHub");
  const { session } = useSession();
  const account = session?.account;

  if (account) {
    return (
      <Link
        href="/app"
        aria-label={th("headerSignedIn", { email: account.email })}
        title={account.email}
        className="inline-flex h-9 items-center gap-2 rounded-full bg-surface px-3 text-sm font-medium text-fg shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
      >
        <span className="size-2 shrink-0 rounded-full bg-emerald-500" aria-hidden />
        <span className="truncate max-w-[10rem]">{t("headerPlaces")}</span>
      </Link>
    );
  }

  return (
    <Link
      href="/signin"
      className="rounded-md px-2 py-1 text-sm font-medium text-fg-muted hover:text-fg"
    >
      {t("headerSignIn")}
    </Link>
  );
}
