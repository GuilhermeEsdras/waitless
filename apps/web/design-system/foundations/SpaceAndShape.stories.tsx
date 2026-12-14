import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SpaceAndShape as Page } from "./SpaceAndShape";

const meta = {
  title: "Foundations/Space and shape",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const SpaceAndShape: StoryObj = {
  name: "Space and shape",
  render: () => <Page />,
};
