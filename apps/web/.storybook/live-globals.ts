import { useSyncExternalStore } from "react";
import { GLOBALS_UPDATED, SET_GLOBALS, UPDATE_GLOBALS } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";
import { type Preferences, preferencesOf, savedPreferences } from "./preferences";

// Documentation pages render outside the stories, so they follow the toolbar through this store.
let current: Preferences | undefined;

const subscribe = (onChange: () => void) => {
  const channel = addons.getChannel();
  const follow = ({ globals }: { globals: Record<string, unknown> }) => {
    const next = preferencesOf(globals);
    if (next.theme === current?.theme && next.locale === current.locale) return;
    current = next;
    onChange();
  };
  channel.on(SET_GLOBALS, follow);
  channel.on(GLOBALS_UPDATED, follow);
  return () => {
    channel.off(SET_GLOBALS, follow);
    channel.off(GLOBALS_UPDATED, follow);
  };
};

export const usePreferences = () => useSyncExternalStore(subscribe, () => (current ??= savedPreferences()));

/** Changes the theme or language of the whole design system, the toolbar included. */
export const updatePreferences = (globals: Partial<Preferences>) =>
  addons.getChannel().emit(UPDATE_GLOBALS, { globals });
