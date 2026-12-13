import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { FeatureList } from "./FeatureList";

const feature = (key: string, title: string) => ({
  key,
  title,
  body: "What it does, in one or two short lines.",
  preview: <p className="fp-piece ticket-number text-7xl">{key}</p>,
});

const meta = {
  title: "Landing/Feature list",
  component: FeatureList,
  parameters: { layout: "padded" },
  args: {
    features: [
      feature("A001", "A poster ready to print"),
      feature("A002", "Any TV becomes the board"),
      feature("A003", "A team with roles"),
    ],
  },
} satisfies Meta<typeof FeatureList>;

export default meta;

export const PicksOnFocus: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    const second = canvas.getByRole("button", { name: "Any TV becomes the board" });
    await expect(second).toHaveAttribute("aria-pressed", "false");
    await userEvent.tab();
    await userEvent.tab();
    await expect(second).toHaveFocus();
    await expect(second).toHaveAttribute("aria-pressed", "true");
  },
};
