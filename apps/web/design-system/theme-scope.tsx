import { NextIntlClientProvider } from "next-intl";
import type { CSSProperties, PropsWithChildren } from "react";
import tokens from "../../../design/tokens.json";
import { messages } from "@/.storybook/i18n";
import type { Preferences } from "@/.storybook/preferences";

export const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const ROLES = ["bg", "surface", "fg", "fgMuted", "hairline", "accent", "onAccent", "danger"] as const;
export type RoleName = (typeof ROLES)[number];

/** A role's color in one theme, with references such as `{color.ink}` resolved. */
export function roleColor(theme: Preferences["theme"], role: RoleName) {
  const value = tokens.semantic[theme][role];
  const name = /^\{color\.(\w+)\}$/.exec(value)?.[1] as keyof typeof tokens.color | undefined;
  return name ? tokens.color[name].value : value;
}

const variables = (theme: Preferences["theme"]) =>
  Object.fromEntries(
    ROLES.flatMap((role) => [
      [`--${kebab(role)}`, roleColor(theme, role)],
      // Tailwind's colors resolve at :root, so they are set here too.
      [`--color-${kebab(role)}`, roleColor(theme, role)],
    ]),
  ) as CSSProperties;

/** Shows something in a theme and language of its own, whatever the rest of the page is using. */
export function ThemeScope({
  theme,
  locale,
  className = "",
  children,
}: PropsWithChildren<Partial<Preferences> & { theme: Preferences["theme"]; className?: string }>) {
  const scope = (
    <div className={`ds-scope ${className}`} style={{ ...variables(theme), colorScheme: theme }}>
      {children}
    </div>
  );
  if (!locale) return scope;
  return (
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="America/Sao_Paulo">
      {scope}
    </NextIntlClientProvider>
  );
}
