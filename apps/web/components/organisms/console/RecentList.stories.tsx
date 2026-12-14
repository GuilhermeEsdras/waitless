import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useExampleData } from "@/design-system/example-data";
import { RecentList } from "./RecentList";

const meta = {
  title: "Organisms/Console/Recent list",
  component: RecentList,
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

export const JustServed: StoryObj = {
  render: function Example() {
    return <RecentList tickets={useExampleData().recent} />;
  },
};
