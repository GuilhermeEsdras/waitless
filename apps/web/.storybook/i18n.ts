import { createTranslator } from "next-intl";
import en from "../messages/en.json";
import ptBR from "../messages/pt-BR.json";

export const messages = { en, "pt-BR": ptBR };

// Play functions run outside React. Match accessible names in the toolbar's language.
export function storyTranslator(globals: { [key: string]: unknown }) {
  const locale = globals.locale === "pt-BR" ? "pt-BR" : "en";
  return createTranslator({ locale, messages: messages[locale] });
}
