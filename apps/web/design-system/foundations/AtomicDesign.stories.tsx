import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AtomicDesign as Page } from "./AtomicDesign";

const meta = {
  title: "Foundations/Atomic design",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const AtomicDesign: StoryObj = {
  name: "Atomic design",
  render: () => <Page />,
};
