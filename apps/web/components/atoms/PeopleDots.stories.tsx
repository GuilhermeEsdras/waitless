import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PeopleDots } from "./PeopleDots";

const meta = {
  title: "Atoms/People dots",
  component: PeopleDots,
  args: { count: 4, max: 9 },
} satisfies Meta<typeof PeopleDots>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
export const Counts: StoryObj<typeof meta> = {
  render: () => (
    <div className="grid gap-5">
      {[1, 4, 9, 42].map((count) => (
        <PeopleDots key={count} count={count} max={9} />
      ))}
    </div>
  ),
};
