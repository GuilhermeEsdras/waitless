import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

export const locales = ["en", "pt-BR"] as const;
export type Locale = (typeof locales)[number];
export const LOCALE_COOKIE = "WAITLESS_LOCALE";

// The language comes from the saved choice, else from the browser. No locale in the URL.
export default getRequestConfig(async () => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const accept = (await headers()).get("accept-language") ?? "";
  const locale: Locale =
    saved === "en" || saved === "pt-BR" ? saved : /^pt\b|,\s*pt\b/i.test(accept) ? "pt-BR" : "en";
  return { locale, messages: (await import(`../messages/${locale}.json`)).default };
});
