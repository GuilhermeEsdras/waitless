import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Type as Page } from "./Type";

const meta = {
  title: "Foundations/Type",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Type: StoryObj = {
  name: "Type",
  render: () => <Page />,
};
