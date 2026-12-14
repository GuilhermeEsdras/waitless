import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { expect } from "storybook/test";
import { useExample } from "@/design-system/example";
import { Button } from "./Button";
import { LineDots } from "./LineDots";

const meta = {
  title: "Atoms/Line dots",
  component: LineDots,
  argTypes: { ahead: { control: { type: "number", min: 0 } }, label: { control: false } },
  args: { ahead: 4, label: "" },
  render: function Example({ ahead }) {
    const t = useTranslations("ds.home");
    return <LineDots ahead={ahead} label={t("lineLabel", { count: ahead })} />;
  },
} satisfies Meta<typeof LineDots>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Waiting: Story = {};
export const NextUp: Story = { args: { ahead: 0 } };
export const LongLine: Story = { args: { ahead: 37 } };

/** Serve someone to see the front dot leave and the line slide one step. */
export const Moving: Story = {
  render: function Moving() {
    const t = useTranslations("ds.home");
    const example = useExample();
    const [ahead, setAhead] = useState(6);
    return (
      <div className="grid justify-items-start gap-6">
        <LineDots ahead={ahead} label={t("lineLabel", { count: ahead })} />
        <Button variant="quiet" disabled={ahead === 0} onClick={() => setAhead(ahead - 1)}>
          {example("serveOne")}
        </Button>
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    // Five people ahead, plus you.
    await expect(canvas.getAllByRole("listitem")).toHaveLength(6);
  },
};
