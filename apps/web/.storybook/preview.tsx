import type { Preview } from "@storybook/nextjs-vite";
import { NextIntlClientProvider } from "next-intl";
import { Big_Shoulders, Geist_Mono, Instrument_Sans } from "next/font/google";
import { useEffect } from "react";
import { StaffShell } from "../components/ui/StaffShell";
import en from "../messages/en.json";
import ptBR from "../messages/pt-BR.json";
import "../app/globals.css";

// The same faces as app/layout.tsx.
const display = Big_Shoulders({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-display-face",
  adjustFontFallback: false,
});
const sans = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans-face" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono-face" });

const messages = { en, "pt-BR": ptBR };

function Page({ theme, children }: { theme: string; children: React.ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add(display.variable, sans.variable, mono.variable);
    root.dataset.theme = theme;
  }, [theme]);
  return children;
}

const preview: Preview = {
  tags: ["autodocs"],
  // The dark test suite in vitest.config.ts sets STORYBOOK_THEME.
  initialGlobals: { theme: process.env.STORYBOOK_THEME ?? "light", locale: "en" },
  globalTypes: {
    theme: {
      description: "Theme",
      toolbar: {
        icon: "mirror",
        dynamicTitle: true,
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
      },
    },
    locale: {
      description: "Language",
      toolbar: {
        icon: "globe",
        dynamicTitle: true,
        items: [
          { value: "en", title: "English" },
          { value: "pt-BR", title: "Português" },
        ],
      },
    },
  },
  decorators: [
    (Story, { globals }) => {
      const locale = globals.locale as keyof typeof messages;
      return (
        <Page theme={globals.theme as string}>
          <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="America/Sao_Paulo">
            <StaffShell>
              <Story />
            </StaffShell>
          </NextIntlClientProvider>
        </Page>
      );
    },
  ],
  parameters: {
    layout: "centered",
    // The theme toolbar sets the page color.
    backgrounds: { disable: true },
    nextjs: { appDirectory: true },
    // An accessibility problem fails the story's test.
    a11y: { test: "error" },
    options: { storySort: { order: ["Welcome", "Foundations", "Base", "Queue", "Console", "Dashboard", "Landing"] } },
  },
};

export default preview;
