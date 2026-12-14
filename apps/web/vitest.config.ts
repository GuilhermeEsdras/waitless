import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

const stories = (theme: "light" | "dark", locale: "en" | "pt-BR") => ({
  plugins: [storybookTest({ configDir: resolve(root, ".storybook") })],
  define: {
    "process.env.STORYBOOK_THEME": JSON.stringify(theme),
    "process.env.STORYBOOK_LOCALE": JSON.stringify(locale),
  },
  test: {
    name: `stories-${theme}-${locale}`,
    browser: {
      enabled: true,
      headless: true,
      // Checks look at the settled screen, not at an animation halfway through.
      provider: playwright({ contextOptions: { reducedMotion: "reduce" } }),
      instances: [{ browser: "chromium" as const }],
    },
  },
});

// Plain logic in a fake DOM, and every Storybook story rendered in a real browser
// in both languages and themes, where its play function and the accessibility checks run as tests.
export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      include: ["lib/**", "components/**"],
      exclude: ["**/*.stories.tsx", "lib/api-schema.ts"],
    },
    projects: [
      {
        resolve: { alias: { "@": root } },
        test: { name: "unit", environment: "happy-dom", include: ["{lib,components,i18n,design-system}/**/*.test.ts"] },
      },
      stories("light", "en"),
      stories("dark", "en"),
      stories("light", "pt-BR"),
      stories("dark", "pt-BR"),
    ],
  },
});
