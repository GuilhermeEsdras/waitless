import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, screen, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { Select } from "./Select";

const meta = {
  title: "Molecules/Select",
  component: Select,
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;

export const PickOne: StoryObj = {
  render: function Example() {
    const t = useExample();
    const [value, setValue] = useState("");
    return (
      <div className="w-80">
        <Select
          label={t("outcome")}
          value={value}
          options={[
            { value: "", label: t("allOutcomes") },
            { value: "SERVED", label: t("served") },
            { value: "NO_SHOW", label: t("outcomeMissed") },
          ]}
          onChange={setValue}
        />
      </div>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    const field = { name: t("ds.example.outcome") };
    // Base UI ties the label to the field right after the first paint.
    await userEvent.click(await canvas.findByRole("combobox", field));
    await waitFor(() => expect(screen.getByRole("listbox", field)).toBeVisible());
    await userEvent.click(await screen.findByRole("option", { name: t("ds.example.outcomeMissed") }));
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    await expect(canvas.getByRole("combobox", field)).toHaveTextContent(t("ds.example.outcomeMissed"));
  },
};
