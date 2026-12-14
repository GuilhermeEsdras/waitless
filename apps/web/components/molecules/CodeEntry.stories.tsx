import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect } from "storybook/test";
import { CodeEntry } from "./CodeEntry";

const meta = { title: "Molecules/Code entry", component: CodeEntry } satisfies Meta<typeof CodeEntry>;

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "brb-7k2");
    await expect(canvas.getByRole("textbox")).toHaveValue("BRB7K2");
    await userEvent.click(canvas.getByRole("button"));
    await expect(getRouter().push).toHaveBeenCalledWith("/join/BRB7K2");
  },
};
