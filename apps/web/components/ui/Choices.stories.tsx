import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";
import { Combobox } from "./Combobox";
import { Select } from "./Select";
import { TabPanel, Tabs } from "./Tabs";

const meta = {
  title: "Base/Choices",
  parameters: {
    docs: {
      description: {
        component:
          "Picking one thing out of several. `Select` up to about a dozen options, `Combobox` when there are enough to type for, `Tabs` for views of the same thing.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

const picked = fn();

function OutcomeSelect() {
  const [value, setValue] = useState("");
  return (
    <Select
      label="Outcome"
      value={value}
      options={[
        { value: "", label: "All outcomes" },
        { value: "SERVED", label: "Served" },
        { value: "NO_SHOW", label: "Missed" },
      ]}
      onChange={(next) => {
        setValue(next);
        picked(next);
      }}
    />
  );
}

export const SelectOne: StoryObj = {
  render: () => <OutcomeSelect />,
  play: async ({ canvas, userEvent }) => {
    picked.mockClear();
    await userEvent.click(canvas.getByRole("combobox", { name: "Outcome" }));
    await waitFor(() => expect(screen.getByRole("listbox", { name: "Outcome" })).toBeVisible());
    await userEvent.click(await screen.findByRole("option", { name: "Missed" }));
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    await expect(picked).toHaveBeenCalledWith("NO_SHOW");
    await expect(canvas.getByRole("combobox", { name: "Outcome" })).toHaveTextContent("Missed");
  },
};

const ZONES = ["America/Sao_Paulo", "America/New_York", "Asia/Tokyo", "Europe/Lisbon", "Europe/London"];

function ZoneCombobox() {
  const [zone, setZone] = useState(ZONES[0]);
  return (
    <Combobox
      label="Time zone"
      value={zone}
      options={ZONES}
      format={(option) => option.replaceAll("_", " ")}
      onChange={setZone}
    />
  );
}

export const TypeToFind: StoryObj = {
  render: () => <ZoneCombobox />,
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole("combobox", { name: "Time zone" });
    await userEvent.clear(field);
    await userEvent.type(field, "lis");
    await waitFor(() => expect(screen.getByRole("listbox", { name: "Time zone" })).toBeVisible());
    await userEvent.click(await screen.findByRole("option", { name: "Europe/Lisbon" }));
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    await expect(field).toHaveValue("Europe/Lisbon");
  },
};

export const Views: StoryObj = {
  render: () => (
    <Tabs
      label="What to show"
      defaultValue="waiting"
      tabs={[
        { value: "waiting", label: "Waiting" },
        { value: "recent", label: "Recent" },
        { value: "tvs", label: "TVs" },
      ]}
    >
      <TabPanel value="waiting" className="pt-4">
        Four people in line.
      </TabPanel>
      <TabPanel value="recent" className="pt-4">
        Eighteen served today.
      </TabPanel>
      <TabPanel value="tvs" className="pt-4">
        One TV paired.
      </TabPanel>
    </Tabs>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Waiting" }));
    await userEvent.keyboard("{ArrowRight}{Enter}");
    await expect(canvas.getByRole("tab", { name: "Recent" })).toHaveAttribute("aria-selected", "true");
    await expect(canvas.getByText("Eighteen served today.")).toBeVisible();
  },
};
