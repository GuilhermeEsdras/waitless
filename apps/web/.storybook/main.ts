import type { StorybookConfig } from "@storybook/nextjs-vite";

const fonts = (family: string) => ({
  from: `../node_modules/@fontsource-variable/${family}/files`,
  to: `/fonts/${family}`,
});

const config: StorybookConfig = {
  framework: "@storybook/nextjs-vite",
  stories: ["../design-system/**/*.stories.tsx", "../components/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y", "@storybook/addon-vitest"],
  // The frame around the stories uses the brand's own fonts, served from here.
  staticDirs: ["./static", fonts("instrument-sans"), fonts("geist-mono")],
  // From the smallest part to the real screens.
  storySorts: [
    {
      order: [
        "Welcome",
        "Foundations",
        ["Atomic design", "Logo", "Color", "Type", "Space and shape", "Motion", "Icons", "Voice"],
        "Atoms",
        "Molecules",
        "Organisms",
        "Templates",
        "Pages",
        ["Customer", "Staff", "Business"],
      ],
    },
  ],
  features: { backgrounds: false, sidebarOnboardingChecklist: false, menuOnboardingChecklist: false },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
};

export default config;
