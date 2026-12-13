import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Ticket } from "./Ticket";

const meta = {
  title: "Queue/Ticket",
  component: Ticket,
  decorators: [
    (Story) => (
      <div className="w-[min(22rem,90vw)]">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    state: { control: "select", options: ["waiting", "called", "served", "noShow", "cancelled"] },
    size: { control: "inline-radio", options: ["md", "lg"] },
    ahead: { control: { type: "number", min: 0 } },
  },
  args: { number: "A042", state: "waiting", top: "Your ticket" },
} satisfies Meta<typeof Ticket>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Waiting: Story = { args: { ahead: 3, bottom: "ahead of you" } };
/** The one loud moment in the product: cobalt floods the ticket. */
export const Called: Story = { args: { state: "called", bottom: "You're up. Go to Chair 2." } };
export const Served: Story = { args: { state: "served", bottom: "Served" } };
export const NoShow: Story = { args: { state: "noShow", bottom: "Marked as absent" } };
export const LongNumber: Story = { args: { number: "W1042", ahead: 128, bottom: "ahead of you" } };
