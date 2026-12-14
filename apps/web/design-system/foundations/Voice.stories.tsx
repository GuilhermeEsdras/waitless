import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Voice as Page } from "./Voice";

const meta = {
  title: "Foundations/Voice",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Voice: StoryObj = {
  name: "Voice",
  render: () => <Page />,
};
