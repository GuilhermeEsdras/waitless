import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExampleData } from "@/design-system/example-data";
import { WaitingList } from "./WaitingList";

const meta = {
  title: "Organisms/Console/Waiting list",
  component: WaitingList,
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

export const InLine: StoryObj = {
  render: function Example() {
    const t = useTranslations("console");
    const [people, setPeople] = useState(useExampleData().waiting);
    return (
      <WaitingList
        people={people}
        busyAction={null}
        onRemove={(number) => setPeople((all) => all.filter((person) => person.number !== number))}
        empty={<p>{t("empty")}</p>}
      />
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("console.removeTicket", { number: "A043" }) }));
    await waitFor(() => expect(canvas.queryByText("A043")).not.toBeInTheDocument());
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
  },
};
