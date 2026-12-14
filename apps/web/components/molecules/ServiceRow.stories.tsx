import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useExampleData } from "@/design-system/example-data";
import { ServiceRow } from "./ServiceRow";

const meta = {
  title: "Molecules/Service row",
  component: ServiceRow,
  parameters: { layout: "padded", controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Outcomes: StoryObj = {
  render: function Example() {
    const { activity } = useExampleData();
    return (
      <ul className="mx-auto max-w-xl divide-y divide-hairline">
        {activity.map((item) => (
          <ServiceRow key={item.number} item={item} />
        ))}
      </ul>
    );
  },
};
