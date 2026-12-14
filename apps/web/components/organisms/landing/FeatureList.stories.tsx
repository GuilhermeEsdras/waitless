import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { FeatureList } from "./FeatureList";

const meta = {
  title: "Organisms/Landing/Feature list",
  component: FeatureList,
  parameters: { layout: "padded", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const PicksOnFocus: StoryObj = {
  render: function Example() {
    const t = useExample();
    const features = (["feature1", "feature2", "feature3"] as const).map((key, i) => ({
      key,
      title: t(key),
      body: t("featureBody"),
      preview: <p className="fp-piece ticket-number text-7xl">A00{i + 1}</p>,
    }));
    return <FeatureList features={features} />;
  },
  play: async ({ canvas, userEvent, globals }) => {
    const second = canvas.getByRole("button", { name: storyTranslator(globals)("ds.example.feature2") });
    await expect(second).toHaveAttribute("aria-pressed", "false");
    await userEvent.tab();
    await userEvent.tab();
    await expect(second).toHaveFocus();
    await expect(second).toHaveAttribute("aria-pressed", "true");
  },
};
