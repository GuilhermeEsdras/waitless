import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Icons as Page } from "./Icons";

const meta = {
  title: "Foundations/Icons",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Icons: StoryObj = {
  name: "Icons",
  render: () => <Page />,
};

/** Only for the tests. */
export const Works: StoryObj = {
  ...Icons,
  tags: ["!dev", "!autodocs"],
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.type(canvas.getByRole("searchbox"), "play");
    await expect(canvas.getAllByRole("listitem")).toHaveLength(1);
    await userEvent.clear(canvas.getByRole("searchbox"));
    await userEvent.type(canvas.getByRole("searchbox"), "zzz");
    await expect(canvas.getByText(t("ds.icons.none"))).toBeVisible();
    await userEvent.clear(canvas.getByRole("searchbox"));
  },
};
