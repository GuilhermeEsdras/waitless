import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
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

function ExampleStage({ current }: { current?: Called }) {
  const t = useTranslations("console");
  return (
    <Stage
      current={current}
      facts={[t("servedToday", { count: 18 }), t("pace", { minutes: 9 })].join(" · ")}
      busyAction={null}
      onAct={act}
    >
      <button type="button" className="btn btn-primary min-h-20 w-full px-3 text-[clamp(1.25rem,6vw,1.5rem)]">
        {t("callNext")} · A042
      </button>
      <Desks />
    </Stage>
  );
}

export const Serving: StoryObj = {
  render: () => <ExampleStage current={called("A041", "Chair 2")} />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    act.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: t("console.served") }));
    await expect(act).toHaveBeenLastCalledWith("A041", "serve");
    await userEvent.click(canvas.getByRole("button", { name: t("console.recall") }));
    await expect(act).toHaveBeenLastCalledWith("A041", "recall");
    await userEvent.click(canvas.getByRole("button", { name: "Chair 1" }));
    await expect(canvas.getByRole("textbox", { name: t("console.desk") })).toHaveValue("Chair 1");
  },
};

export const NobodyAtTheDesk: StoryObj = {
  render: () => <ExampleStage />,
  play: async ({ canvas, globals }) => {
    const t = storyTranslator(globals);
    for (const name of [t("console.served"), t("console.recall"), t("console.noShow")]) {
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
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    act.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: `${t("console.served")}: A039` }));
    await expect(act).toHaveBeenCalledWith("A039", "serve");
  },
};

function Line() {
  const t = useTranslations("console");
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
      empty={<p>{t("empty")}</p>}
    />
  );
}

export const Waiting: StoryObj = {
  render: () => <Line />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("console.removeTicket", { number: "A043" }) }));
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
