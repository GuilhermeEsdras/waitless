import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Cover } from "./Cover";
import { Welcome as WelcomePage } from "./Welcome";

const meta = {
  title: "Welcome",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Welcome: StoryObj = { render: () => <WelcomePage /> };

/** Only for the tests: playing it in front of a visitor would spoil the opening. */
export const CallsTheTicket: StoryObj = {
  ...Welcome,
  tags: ["!dev", "!autodocs"],
  play: async ({ canvas, canvasElement, userEvent, globals }) => {
    const t = storyTranslator(globals);
    // A class only this folder uses: without it, .storybook/preview.css stopped reading these files.
    await expect(canvasElement.querySelector(".size-20")).toHaveStyle({ width: "80px" });
    // Press until the ticket is called, however far the opening animation got.
    while (canvas.queryByRole("button", { name: t("ds.home.call") }))
      await userEvent.click(canvas.getByRole("button", { name: t("ds.home.call") }));
    await expect(canvas.getAllByText(t("ds.home.ticketCalled"))[0]).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: t("ds.home.again") }));
    await expect(canvas.getByRole("list", { name: t("ds.home.lineLabel", { count: 3 }) })).toBeVisible();
  },
};

/** Only for `pnpm cover`, which turns it into the cover image. */
export const CoverImage: StoryObj = { tags: ["!dev", "!autodocs"], render: () => <Cover /> };
