import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";
import { useExample } from "@/design-system/example";
import { QueueStatusTag, QueueTicket } from "./QueueTicket";

const meta = {
  title: "Molecules/Queue ticket",
  component: QueueTicket,
  parameters: { layout: "padded" },
  argTypes: {
    status: { control: "inline-radio", options: ["OPEN", "PAUSED", "CLOSED"] },
    waiting: { control: { type: "number", min: 0 } },
  },
  args: { children: null, letter: "A", status: "OPEN", waiting: 4 },
  render: function Example(args) {
    const t = useExample();
    const tc = useTranslations("console");
    return (
      <div className="mx-auto max-w-xl">
        <QueueTicket {...args}>
          <div>
            <p className="text-2xl font-semibold tracking-[-0.02em]">{t("haircut")}</p>
            <p className="mt-1">
              <QueueStatusTag status={args.status} label={tc(`status${args.status}`)} />
            </p>
          </div>
        </QueueTicket>
      </div>
    );
  },
} satisfies Meta<typeof QueueTicket>;

export default meta;

export const Open: StoryObj<typeof meta> = {};
export const Paused: StoryObj<typeof meta> = { args: { status: "PAUSED", waiting: 12 } };
export const Closed: StoryObj<typeof meta> = { args: { status: "CLOSED", waiting: 0 } };
