"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

export function LanguageSwitch() {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const next = locale === "en" ? "pt-BR" : "en";
  return (
    <button
      type="button"
      className="rounded-full px-3 py-2 text-sm font-medium text-fg-muted transition-colors hover:text-fg"
      lang={next}
      onClick={() => {
        document.cookie = `WAITLESS_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      {t("language")}
    </button>
  );
}
