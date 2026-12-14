import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { DeskPicker } from "./DeskPicker";

const meta = {
  title: "Molecules/Desk picker",
  component: DeskPicker,
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Chairs: StoryObj = {
  render: function Example() {
    const t = useExample();
    const [desk, setDesk] = useState("");
    return (
      <div className="w-[min(26rem,90vw)]">
        <DeskPicker desks={[t("chair1"), t("chair2"), t("chair3")]} value={desk} onChange={setDesk} />
      </div>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("ds.example.chair1") }));
    await expect(canvas.getByRole("textbox", { name: t("console.desk") })).toHaveValue(t("ds.example.chair1"));
  },
};
