import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import type { Called, RecentTicket } from "@/lib/api";
import { DeskPicker } from "./DeskPicker";
import { RecentList } from "./RecentList";
import { OtherDesks, Stage } from "./Stage";
import { WaitingList } from "./WaitingList";

const meta = {
  title: "Console/Parts",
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

const called = (number: string, desk: string | null) =>
  ({ number, desk, calledAt: "2026-12-12T13:20:00Z" }) as unknown as Called;
const act = fn();

function Desks() {
  const [desk, setDesk] = useState("Chair 2");
  return <DeskPicker desks={["Chair 1", "Chair 2", "Chair 3"]} value={desk} onChange={setDesk} />;
}

const stage = (current?: Called) => (
  <Stage current={current} facts="18 served today · ~9 min / ticket" busyAction={null} onAct={act}>
    <button type="button" className="btn btn-primary min-h-20 w-full text-2xl">
      Call next · A042
    </button>
    <Desks />
  </Stage>
);

export const Serving: StoryObj = {
  render: () => stage(called("A041", "Chair 2")),
  play: async ({ canvas, userEvent }) => {
    act.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Served" }));
    await expect(act).toHaveBeenLastCalledWith("A041", "serve");
    await userEvent.click(canvas.getByRole("button", { name: "Call again" }));
    await expect(act).toHaveBeenLastCalledWith("A041", "recall");
    await userEvent.click(canvas.getByRole("button", { name: "Chair 1" }));
    await expect(canvas.getByRole("textbox", { name: "Desk" })).toHaveValue("Chair 1");
  },
};

export const NobodyAtTheDesk: StoryObj = {
  render: () => stage(),
  play: async ({ canvas }) => {
    for (const name of ["Served", "Call again", "Missed"]) {
      await expect(canvas.getByRole("button", { name })).toBeDisabled();
    }
  },
};

export const AtTheOtherDesks: StoryObj = {
  render: () => (
    <OtherDesks
      tickets={[called("A039", "Chair 1"), called("A040", "Consultório Dra. Ana Beatriz"), called("A038", null)]}
      busyAction={null}
      onAct={act}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    act.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Served: A039" }));
    await expect(act).toHaveBeenCalledWith("A039", "serve");
  },
};

function Line() {
  const [people, setPeople] = useState([
    { number: "A042", firstName: "Hugo" },
    { number: "A043", firstName: null },
    { number: "A044", firstName: "Maximiliano Bartolomeu de Albuquerque" },
  ]);
  return (
    <WaitingList
      people={people as Parameters<typeof WaitingList>[0]["people"]}
      busyAction={null}
      onRemove={(number) => setPeople((all) => all.filter((person) => person.number !== number))}
      empty={<p>The line is empty.</p>}
    />
  );
}

export const Waiting: StoryObj = {
  render: () => <Line />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove A043" }));
    await waitFor(() => expect(canvas.queryByText("A043")).not.toBeInTheDocument());
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
  },
};

const closed = (number: string, firstName: string | null, status: string) =>
  ({
    number,
    firstName,
    status,
    desk: "Chair 1",
    issuedAt: "2026-12-12T13:00:00Z",
    closedAt: "2026-12-12T13:30:00Z",
  }) as unknown as RecentTicket;

export const Recent: StoryObj = {
  render: () => (
    <RecentList
      tickets={[
        closed("A040", "Elisa", "SERVED"),
        closed("A039", null, "NO_SHOW"),
        closed("A038", "Caio", "CANCELLED"),
      ]}
    />
  ),
};
