import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { QueueSummary } from "@/lib/api";
import { useExample } from "@/design-system/example";
import { useExampleData } from "@/design-system/example-data";
import { QueueItem } from "./QueueItem";

const meta = {
  title: "Organisms/Dashboard/Queue card",
  component: QueueItem,
  parameters: { layout: "padded", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-2xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

function Card(changes: Partial<QueueSummary>) {
  const { queue } = useExampleData();
  return <QueueItem queue={{ ...queue, ...changes }} canManage csrfToken="demo" onChanged={() => {}} />;
}

export const Open: StoryObj = { render: () => <Card /> };
export const Paused: StoryObj = { render: () => <Card status="PAUSED" viewers={0} nowServing={[]} /> };
export const NoDesksYet: StoryObj = { render: () => <Card desks={[]} nowServing={[]} /> };
export const LongNames: StoryObj = {
  render: function Example() {
    const t = useExample();
    return <Card name={t("longQueue")} desks={[t("longDesk"), t("room")]} waiting={412} />;
  },
};
