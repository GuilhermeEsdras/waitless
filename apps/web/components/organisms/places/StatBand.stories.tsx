import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useExample } from "@/design-system/example";
import { StatBand } from "./StatBand";

const meta = {
  title: "Organisms/Dashboard/Stat band",
  component: StatBand,
  parameters: { layout: "padded", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-4xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

export const Today: StoryObj = {
  render: function Example() {
    const t = useExample();
    return (
      <StatBand
        label={t("today")}
        waiting={{ label: t("waitingNow"), value: 4 }}
        stats={[
          { label: t("servedToday"), value: 18 },
          { label: t("averageWait"), value: null, empty: t("noData") },
          { label: t("watching"), value: 3, live: true },
        ]}
      />
    );
  },
};
