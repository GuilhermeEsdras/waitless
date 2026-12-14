import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, screen, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { Combobox } from "./Combobox";

const meta = {
  title: "Molecules/Combobox",
  component: Combobox,
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;

const ZONES = ["America/Sao_Paulo", "America/New_York", "Asia/Tokyo", "Europe/Lisbon", "Europe/London"];

export const TypeToFind: StoryObj = {
  render: function Example() {
    const t = useExample();
    const [zone, setZone] = useState(ZONES[0]);
    return (
      <div className="w-80">
        <Combobox
          label={t("timeZone")}
          value={zone}
          options={ZONES}
          format={(option) => option.replaceAll("_", " ")}
          onChange={setZone}
        />
      </div>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const label = { name: storyTranslator(globals)("ds.example.timeZone") };
    const field = canvas.getByRole("combobox", label);
    await userEvent.clear(field);
    await userEvent.type(field, "lis");
    await waitFor(() => expect(screen.getByRole("listbox", label)).toBeVisible());
    await userEvent.click(await screen.findByRole("option", { name: "Europe/Lisbon" }));
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    await expect(field).toHaveValue("Europe/Lisbon");
  },
};
