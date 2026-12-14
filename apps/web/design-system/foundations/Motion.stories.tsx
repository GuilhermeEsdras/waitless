import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Motion as Page } from "./Motion";

const meta = {
  title: "Foundations/Motion",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Motion: StoryObj = {
  name: "Motion",
  render: () => <Page />,
};

/** Only for the tests. */
export const Works: StoryObj = {
  ...Motion,
  tags: ["!dev", "!autodocs"],
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("ds.motion.serve") }));
    // Five people ahead, plus you.
    await expect(
      within(canvas.getByRole("list", { name: t("ds.home.lineLabel", { count: 5 }) })).getAllByRole("listitem"),
    ).toHaveLength(6);
  },
};
