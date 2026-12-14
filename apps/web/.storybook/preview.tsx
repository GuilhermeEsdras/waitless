import { DocsContainer, type DocsContainerProps } from "@storybook/addon-docs/blocks";
import type { Preview } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { NextIntlClientProvider } from "next-intl";
import { type PropsWithChildren, useLayoutEffect } from "react";
import { sessionChanged } from "../components/molecules/AccountLink";
import { StaffProviders, StaffShell } from "../components/templates/StaffShell";
import { startDemo } from "../design-system/demo-api";
import { installDemoStorage } from "../design-system/demo-storage";
import { DocsPage } from "../design-system/DocsPage";
import { THEME_EVENT } from "../lib/theme-script";
import { messages } from "./i18n";
import { updatePreferences, usePreferences } from "./live-globals";
import { type Preferences, preferencesOf, savedLocale, savedPreferences, savedTheme } from "./preferences";
import { themes } from "./theme";
import "./preview.css";

/** The page around a story: its theme, its language and what the signed-in screens share. */
function Frame({ theme, locale, children }: PropsWithChildren<Preferences>) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    if (root.dataset.theme === theme) return;
    root.dataset.theme = theme;
    window.dispatchEvent(new Event(THEME_EVENT));
  }, [theme, locale]);
  return (
    <Language locale={locale}>
      <StaffShell>{children}</StaffShell>
    </Language>
  );
}

const Language = ({ locale, children }: PropsWithChildren<Pick<Preferences, "locale">>) => (
  <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="America/Sao_Paulo">
    {children}
  </NextIntlClientProvider>
);

/** Storybook gives each story on a documentation page its own React root. The page shows the toasts for all. */
const DocsStory = ({ children }: PropsWithChildren) => (
  <Language locale={usePreferences().locale}>
    <StaffProviders>{children}</StaffProviders>
  </Language>
);

function Docs({ context, children }: PropsWithChildren<DocsContainerProps>) {
  const preferences = usePreferences();
  return (
    <DocsContainer context={context} theme={themes[preferences.theme]}>
      <Frame {...preferences}>{children}</Frame>
    </DocsContainer>
  );
}

// The product's own theme button works here too: it saves the choice, and the whole design system follows.
window.__waitlessTheme = () => {
  const theme = savedTheme();
  document.documentElement.dataset.theme = theme;
  updatePreferences({ theme });
};

const storage = installDemoStorage();

const preview: Preview = {
  tags: ["autodocs"],
  // Vitest runs the stories in each language and theme.
  initialGlobals: process.env.STORYBOOK_THEME
    ? { theme: process.env.STORYBOOK_THEME, locale: process.env.STORYBOOK_LOCALE }
    : savedPreferences(),
  beforeEach: ({ parameters }) => {
    storage.clear();
    startDemo(parameters.demo);
    sessionChanged();
    // The product's language switch works too: it saves a cookie and asks the router for the page again.
    getRouter().refresh.mockImplementation(() => updatePreferences({ locale: savedLocale() }));
  },
  decorators: [
    // A whole screen loads its data again when the language changes, as a page load would.
    (Story, { globals, parameters, viewMode }) =>
      viewMode === "docs" ? (
        <DocsStory>
          <Story />
        </DocsStory>
      ) : (
        <Frame {...preferencesOf(globals)}>
          <Story key={parameters.wholeScreen ? String(globals.locale) : undefined} />
        </Frame>
      ),
  ],
  parameters: {
    layout: "centered",
    nextjs: { appDirectory: true },
    // An accessibility problem fails the story's test.
    a11y: { test: "error" },
    docs: { container: Docs, page: DocsPage },
  },
};

export default preview;
