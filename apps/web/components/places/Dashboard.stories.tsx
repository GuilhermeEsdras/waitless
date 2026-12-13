import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import type { DaySummary, QueueSummary } from "@/lib/api";
import { AddButton } from "./AddButton";
import { DeskEditor } from "./DeskEditor";
import { QueueItem } from "./QueueItem";
import { StatBand } from "./StatBand";
import { WeekChart } from "./WeekChart";

const meta = {
  title: "Dashboard/Parts",
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-2xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

const queue: QueueSummary = {
  code: "BRB7K2",
  name: "Haircut",
  prefix: "A",
  status: "OPEN",
  desks: ["Chair 1", "Chair 2", "Chair 3"],
  nowServing: [{ number: "A041", desk: "Chair 1" }],
  waiting: 4,
  servedToday: 18,
  averageServiceSeconds: 540,
  viewers: 3,
  staffLink: false,
  locationId: null,
} as QueueSummary;

const item = (overrides: Partial<QueueSummary> = {}, canManage = true) => (
  <QueueItem queue={{ ...queue, ...overrides }} canManage={canManage} csrfToken="" onChanged={() => {}} />
);

export const OpenQueue: StoryObj = { render: () => item() };
export const PausedQueue: StoryObj = { render: () => item({ status: "PAUSED", viewers: 0, nowServing: [] }) };
export const NoDesksYet: StoryObj = { render: () => item({ desks: [], nowServing: [] }) };
export const LongNames: StoryObj = {
  render: () =>
    item({
      name: "Coleta de sangue e entrega de exames para convênios e particulares",
      desks: ["Guichê preferencial", "Consultório Dra. Ana"],
      waiting: 412,
    }),
};

export const Numbers: StoryObj = {
  render: () => (
    <StatBand
      label="Today"
      waiting={{ label: "Waiting now", value: 4 }}
      stats={[
        { label: "Served today", value: 18 },
        { label: "Average wait", value: null, empty: "No data yet" },
        { label: "Watching", value: 3, live: true },
      ]}
    />
  ),
};

const days = [12, 0, 31, 24, 40, 52, 18].map(
  (served, i) => ({ day: `2026-12-${String(i + 1).padStart(2, "0")}`, served, noShow: i % 3 }) as DaySummary,
);
export const Week: StoryObj = {
  render: () => (
    <div className="max-w-sm">
      <WeekChart days={days} />
    </div>
  ),
};

const changeDesks = fn(async () => {});
export const Desks: StoryObj = {
  render: () => <DeskEditor desks={["Chair 1"]} busy={false} onChange={changeDesks} />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    changeDesks.mockClear();
    await userEvent.type(canvas.getByRole("textbox"), "Chair");
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "2" }));
    await userEvent.click(canvas.getByRole("button", { name: t("places.addDesks", { count: 2 }) }));
    await expect(changeDesks).toHaveBeenCalledWith(["Chair 1", "Chair 2", "Chair 3"]);
  },
};

const add = fn(async () => {});
export const AddQueue: StoryObj = {
  render: () => (
    <AddButton label="Add a queue" field="Queue name" placeholder="Beard" hint="What people line up for." onAdd={add} />
  ),
  play: async ({ canvas, userEvent }) => {
    add.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Add a queue" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Add a queue" }));
    await userEvent.type(dialog.getByRole("textbox", { name: "Queue name" }), "Beard{Enter}");
    await expect(add).toHaveBeenCalledWith("Beard");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  },
};
