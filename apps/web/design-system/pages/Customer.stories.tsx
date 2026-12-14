import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import JoinPage from "@/app/join/[code]/page";
import TicketPage from "@/app/t/[token]/page";

const meta = {
  title: "Pages/Customer",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true }, wholeScreen: true },
} satisfies Meta;

export default meta;

export const JoinTheLine: StoryObj = {
  parameters: { nextjs: { navigation: { segments: [["code", "BRB7K2"]] } } },
  render: () => <JoinPage />,
  play: async ({ canvas, globals }) => {
    const t = storyTranslator(globals);
    await waitFor(() => expect(canvas.getByRole("heading", { name: t("ds.example.haircut") })).toBeVisible());
  },
};

const onATicket = { nextjs: { navigation: { segments: [["token", "demo"]] } } };

export const TicketWaiting: StoryObj = {
  parameters: onATicket,
  render: () => <TicketPage />,
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText("A045")).toBeVisible());
  },
};

export const TicketCalled: StoryObj = {
  parameters: {
    ...onATicket,
    demo: { called: true },
    // The checker can't see the cobalt behind the page, so contrast.test.ts measures this one.
    a11y: { config: { rules: [{ id: "color-contrast", enabled: false }] } },
  },
  render: () => <TicketPage />,
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText("A045")).toBeVisible());
  },
};
