import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";
import { ThemeToggle } from "./ThemeToggle";

const meta = { title: "Atoms/Theme toggle", component: ThemeToggle } satisfies Meta<typeof ThemeToggle>;

export default meta;

export const Default: StoryObj<typeof meta> = {};

/** Only for the tests: it would change the theme of whoever is looking. */
export const ChangesTheTheme: StoryObj<typeof meta> = {
  tags: ["!dev", "!autodocs"],
  play: async ({ canvas, userEvent, globals }) => {
    const root = document.documentElement;
    const button = canvas.getByRole("button");
    await userEvent.click(button);
    await waitFor(() => expect(root.dataset.theme).not.toBe(globals.theme));
    await userEvent.click(button);
    await waitFor(() => expect(root.dataset.theme).toBe(globals.theme));
  },
};
