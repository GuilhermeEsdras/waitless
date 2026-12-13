import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

const stories = (theme: "light" | "dark") => ({
  plugins: [storybookTest({ configDir: resolve(root, ".storybook") })],
  define: { "process.env.STORYBOOK_THEME": JSON.stringify(theme) },
  test: {
    name: `stories-${theme}`,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({}),
      instances: [{ browser: "chromium" as const }],
    },
  },
});

// Plain logic in a fake DOM, and every Storybook story rendered in a real browser
// in both themes, where its play function and the accessibility checks run as tests.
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
        test: { name: "unit", environment: "happy-dom", include: ["{lib,components,i18n}/**/*.test.ts"] },
      },
      stories("light"),
      stories("dark"),
    ],
  },
});
