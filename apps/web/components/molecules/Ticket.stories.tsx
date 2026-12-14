import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ComponentProps } from "react";
import { useExample } from "@/design-system/example";
import { Ticket } from "./Ticket";

type Args = ComponentProps<typeof Ticket>;

const meta = {
  title: "Molecules/Ticket",
  component: Ticket,
  decorators: [
    (Story) => (
      <div className="w-[min(25rem,90vw)]">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    state: { control: "select", options: ["waiting", "called", "served", "noShow", "cancelled"] },
    size: { control: "inline-radio", options: ["md", "lg"] },
    ahead: { control: { type: "number", min: 0 } },
    top: { control: "text" },
    bottom: { control: "text" },
  },
  args: { number: "A042", state: "waiting", size: "md" },
  // The sentence follows the state, as it does in the product.
  render: function Example(args) {
    const t = useExample();
    const bottom = {
      waiting: "ahead",
      called: "called",
      served: "served",
      noShow: "missed",
      cancelled: "missed",
    } as const;
    return <Ticket {...args} top={args.top ?? t("yourTicket")} bottom={args.bottom ?? t(bottom[args.state])} />;
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Waiting: Story = { args: { ahead: 3 } };
/** The one loud moment in the product: cobalt floods the ticket. */
export const Called: Story = { args: { state: "called" } };
export const Served: Story = { args: { state: "served" } };
export const Missed: Story = { args: { state: "noShow" } };
export const LongNumber: Story = { args: { number: "W1042", ahead: 128 } };
