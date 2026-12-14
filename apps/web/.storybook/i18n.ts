import { createTranslator } from "next-intl";
import ds from "../design-system/messages/en.json";
import dsPtBR from "../design-system/messages/pt-BR.json";
import en from "../messages/en.json";
import ptBR from "../messages/pt-BR.json";
import { preferencesOf } from "./preferences";

// The product's own copy, plus the design system's texts and example data under `ds`.
export const messages = { en: { ...en, ds }, "pt-BR": { ...ptBR, ds: dsPtBR } };

// Play functions run outside React. Match accessible names in the toolbar's language.
export function storyTranslator(globals: Record<string, unknown>) {
  const { locale } = preferencesOf(globals);
  return createTranslator({ locale, messages: messages[locale] });
}
