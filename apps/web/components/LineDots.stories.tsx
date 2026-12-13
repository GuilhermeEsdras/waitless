import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { LineDots } from "./LineDots";

const meta = {
  title: "Queue/Line dots",
  component: LineDots,
  args: { ahead: 4, label: "4 people ahead of you" },
} satisfies Meta<typeof LineDots>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Waiting: Story = {};
export const NextUp: Story = { args: { ahead: 0, label: "You are next" } };
export const LongLine: Story = { args: { ahead: 37, label: "37 people ahead of you" } };

/** Serve someone to see the front dot leave and the line slide one step. */
export const Moving: Story = {
  render: function Moving() {
    const [ahead, setAhead] = useState(6);
    return (
      <div className="grid justify-items-start gap-6">
        <LineDots ahead={ahead} label={`${ahead} people ahead of you`} />
        <button type="button" className="btn btn-quiet" disabled={ahead === 0} onClick={() => setAhead(ahead - 1)}>
          Serve one
        </button>
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    // Five people ahead, plus you.
    await expect(canvas.getAllByRole("listitem")).toHaveLength(6);
  },
};
