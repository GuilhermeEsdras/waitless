import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Color as Page } from "./Color";

const meta = {
  title: "Foundations/Color",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Color: StoryObj = {
  name: "Color",
  render: () => <Page />,
};
