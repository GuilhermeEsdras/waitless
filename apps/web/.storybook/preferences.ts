import { THEME_KEY } from "../lib/theme-script";

type Theme = "light" | "dark";
type Locale = "en" | "pt-BR";
export type Preferences = { theme: Theme; locale: Locale };

const LOCALE_COOKIE = "WAITLESS_LOCALE";

const oneOf = <T extends string>(value: string | null | undefined, options: readonly T[]) =>
  options.find((option) => option === value);

/**
 * The theme and language of the design system. A link can carry them; otherwise they are the same
 * saved choices the product uses, so someone who reads Waitless in Portuguese at night finds the
 * design system that way too.
 */
export function savedPreferences(): Preferences {
  const linked = new URLSearchParams(window.location.search).get("globals") ?? "";
  return {
    theme: oneOf(/theme:(\w+)/.exec(linked)?.[1], ["light", "dark"]) ?? savedTheme(),
    locale:
      oneOf(/locale:([\w-]+)/.exec(linked)?.[1], ["en", "pt-BR"]) ??
      savedLocale() ??
      (/^pt\b/i.test(navigator.language) ? "pt-BR" : "en"),
  };
}

export function savedTheme(): Theme {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(THEME_KEY);
  } catch {
    // Storage can be blocked: the system's theme is a fine answer.
  }
  return oneOf(stored, ["light", "dark"]) ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

export const savedLocale = () =>
  oneOf(new RegExp(`${LOCALE_COOKIE}=([\\w-]+)`).exec(document.cookie)?.[1], ["en", "pt-BR"]);

export function savePreferences({ theme, locale }: Preferences) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Nothing to do: the choice lasts until the page is closed.
  }
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

/** Reads the two values out of Storybook's globals. */
export const preferencesOf = (globals: Record<string, unknown>): Preferences => ({
  theme: globals.theme === "dark" ? "dark" : "light",
  locale: globals.locale === "pt-BR" ? "pt-BR" : "en",
});
