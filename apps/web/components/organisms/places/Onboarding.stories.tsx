import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { Onboarding } from "./Onboarding";

const meta = {
  title: "Organisms/Dashboard/Onboarding",
  component: Onboarding,
  parameters: { layout: "padded", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

export const FirstVisit: StoryObj = { render: () => <Onboarding csrfToken="demo" onDone={fn()} /> };
