import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Mark, Wordmark } from "./Mark";

const meta = {
  title: "Atoms/Mark",
  component: Mark,
  args: { className: "size-24", animated: false },
} satisfies Meta<typeof Mark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Symbol: Story = {};
export const WithTheName: Story = {
  name: "Wordmark",
  render: () => (
    <span className="scale-150">
      <Wordmark />
    </span>
  ),
};
export const DrawingItself: Story = { args: { className: "size-40", animated: true } };
