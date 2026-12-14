import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Screens } from "./Screens";

const meta = {
  title: "Organisms/Console/TV pairing",
  component: Screens,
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

const access = { staffKey: "demo" };

export const Paired: StoryObj = { render: () => <Screens code="BRB7K2" access={access} /> };
