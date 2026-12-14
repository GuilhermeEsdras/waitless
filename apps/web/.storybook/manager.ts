import { createElement as h, useEffect } from "react";
import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { addons, types, useGlobals } from "storybook/manager-api";
import en from "../design-system/messages/en.json";
import ptBR from "../design-system/messages/pt-BR.json";
import { labelKey } from "../design-system/labels";
import { type Preferences, preferencesOf, savedPreferences, savePreferences } from "./preferences";
import { themes } from "./theme";

const copy = { en, "pt-BR": ptBR };

/** Dresses the whole frame: colors, sidebar names and page language. */
function dress({ theme, locale }: Preferences) {
  const names: Record<string, string> = copy[locale].sidebar;
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = locale;
  addons.setConfig({
    theme: themes[theme],
    sidebar: { renderLabel: ({ name }) => names[labelKey(name, names)] ?? name },
    // The home, the foundations and the whole screens have nothing to configure: they get all the space.
    layoutCustomisations: {
      showPanel: ({ storyId }, shown) => (/^(welcome|foundations|pages)-/.test(storyId ?? "") ? false : shown),
    },
  });
}

/** Theme and language, one press each, on every page. */
function Preferences() {
  const [globals, updateGlobals] = useGlobals();
  const { theme, locale } = preferencesOf(globals);
  const t = copy[locale].toolbar;
  const next = theme === "dark" ? "light" : "dark";
  return h(
    "div",
    { className: "wl-tools" },
    h(
      "button",
      {
        type: "button",
        className: "wl-theme",
        "aria-label": t[next],
        title: t[next],
        onClick: () => updateGlobals({ theme: next }),
      },
      h(
        "svg",
        { viewBox: "0 0 24 24", "aria-hidden": true },
        h("circle", { cx: 12, cy: 12, r: 5 }),
        h("path", {
          className: "wl-rays",
          d: "M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
        }),
        h("path", { className: "wl-moon", d: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" }),
      ),
    ),
    h(
      "div",
      { className: "wl-locale", role: "group", "aria-label": t.language, "data-locale": locale },
      ...(["en", "pt-BR"] as const).map((value) =>
        h(
          "button",
          {
            key: value,
            type: "button",
            lang: value,
            "aria-pressed": locale === value,
            onClick: () => updateGlobals({ locale: value }),
          },
          value === "en" ? "EN" : "PT",
        ),
      ),
    ),
  );
}

/** The browser tab says Waitless, not the tool's name. */
function useTabTitle() {
  useEffect(() => {
    const rename = () => {
      const title = document.title.replace(/\s*[⋅·-]?\s*Storybook$/, "");
      const named = title.includes("Waitless") ? title : `${title || "Design system"} · Waitless`;
      if (document.title !== named) document.title = named;
    };
    rename();
    const watcher = new MutationObserver(rename);
    watcher.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watcher.disconnect();
  }, []);
}

dress(savedPreferences());

addons.register("waitless", () => {
  const follow = ({ globals }: { globals: Record<string, unknown> }) => {
    const preferences = preferencesOf(globals);
    dress(preferences);
    savePreferences(preferences);
  };
  addons.getChannel().on(SET_GLOBALS, follow);
  addons.getChannel().on(GLOBALS_UPDATED, follow);

  addons.add("waitless/preferences", {
    type: types.TOOL,
    title: "Theme and language",
    match: ({ tabId }) => !tabId,
    render: function Tools() {
      useTabTitle();
      return h(Preferences);
    },
  });
});
