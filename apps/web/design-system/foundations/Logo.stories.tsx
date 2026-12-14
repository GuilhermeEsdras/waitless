import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Logo as Page } from "./Logo";

const meta = {
  title: "Foundations/Logo",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Logo: StoryObj = {
  name: "Logo",
  render: () => <Page />,
};
