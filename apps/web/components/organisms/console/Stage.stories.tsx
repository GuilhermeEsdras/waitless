import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Button } from "@/components/atoms/Button";
import { DeskPicker } from "@/components/molecules/DeskPicker";
import { useExampleData } from "@/design-system/example-data";
import { Stage } from "./Stage";

const meta = {
  title: "Organisms/Console/Stage",
  component: Stage,
  parameters: { layout: "padded", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-2xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

const act = fn();

function ExampleStage({ empty }: { empty?: boolean }) {
  const t = useTranslations("console");
  const { queue, called } = useExampleData();
  const [desk, setDesk] = useState("");
  return (
    <Stage
      current={empty ? undefined : called[0]}
      facts={[t("servedToday", { count: 18 }), t("pace", { minutes: 9 })].join(" · ")}
      busyAction={null}
      onAct={act}
    >
      <Button className="min-h-20 w-full px-3 text-[clamp(1.25rem,6vw,1.5rem)]">{t("callNext")} · A042</Button>
      <DeskPicker desks={queue.desks} value={desk || queue.desks[1]} onChange={setDesk} />
    </Stage>
  );
}

export const Serving: StoryObj = {
  render: () => <ExampleStage />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    act.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: t("console.served") }));
    await expect(act).toHaveBeenLastCalledWith("A041", "serve");
    await userEvent.click(canvas.getByRole("button", { name: t("console.recall") }));
    await expect(act).toHaveBeenLastCalledWith("A041", "recall");
    await userEvent.click(canvas.getByRole("button", { name: t("ds.example.chair1") }));
    await expect(canvas.getByRole("textbox", { name: t("console.desk") })).toHaveValue(t("ds.example.chair1"));
  },
};

export const NobodyAtTheDesk: StoryObj = {
  render: () => <ExampleStage empty />,
  play: async ({ canvas, globals }) => {
    const t = storyTranslator(globals);
    for (const name of [t("console.served"), t("console.recall"), t("console.noShow")]) {
      await expect(canvas.getByRole("button", { name })).toBeDisabled();
    }
  },
};
