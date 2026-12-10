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
      <div className="inline-flex items-center gap-1.5">
        {account.admin && (
          <Link
            href="/admin"
            className="inline-flex h-9 items-center rounded-full bg-[var(--color-cobalt)] px-3 text-xs font-semibold text-white shadow-sm transition-transform hover:opacity-95 active:scale-95"
          >
            {th("adminPill")}
          </Link>
        )}
        <Link
          href="/app"
          aria-label={th("headerSignedIn", { email: account.email })}
          title={account.email}
          className="inline-flex h-9 items-center gap-2 rounded-full bg-surface px-3 text-sm font-medium text-fg shadow-[inset_0_0_0_1px_var(--hairline)] transition-all hover:shadow-[inset_0_0_0_1px_var(--fg-muted)]"
        >
          <span className="size-2 shrink-0 rounded-full bg-emerald-500" aria-hidden />
          <span className="max-w-[10rem] truncate">{t("headerPlaces")}</span>
        </Link>
      </div>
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
