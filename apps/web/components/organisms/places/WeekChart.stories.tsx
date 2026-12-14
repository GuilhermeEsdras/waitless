import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { week } from "@/design-system/example-data";
import { WeekChart } from "./WeekChart";

const meta = {
  title: "Organisms/Dashboard/Week chart",
  component: WeekChart,
  parameters: { layout: "padded", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

export const SevenDays: StoryObj = { render: () => <WeekChart days={week} /> };
