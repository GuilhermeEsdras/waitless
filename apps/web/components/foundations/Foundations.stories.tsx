import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as tokens from "./Tokens";

const meta = {
  title: "Foundations/Tokens",
  parameters: {
    layout: "padded",
    docs: { description: { component: "Read live from `design/tokens.json`, the single source of truth." } },
  },
} satisfies Meta;

export default meta;

export const Colors: StoryObj = { render: () => <tokens.Colors /> };
export const Typography: StoryObj = { render: () => <tokens.Typography /> };
export const Shape: StoryObj = { render: () => <tokens.Shape /> };
export const Motion: StoryObj = { render: () => <tokens.Motion /> };
