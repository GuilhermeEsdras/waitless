import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { DeskEditor } from "./DeskEditor";

const meta = {
  title: "Organisms/Dashboard/Desk editor",
  component: DeskEditor,
  parameters: { layout: "padded", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

const change = fn(async () => {});

export const SeveralAtOnce: StoryObj = {
  render: function Example() {
    const t = useExample();
    return <DeskEditor desks={[t("chair1")]} busy={false} onChange={change} />;
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    change.mockClear();
    await userEvent.type(canvas.getByRole("textbox"), t("ds.example.chair"));
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "2" }));
    await userEvent.click(canvas.getByRole("button", { name: t("places.addDesks", { count: 2 }) }));
    await expect(change).toHaveBeenCalledWith([t("ds.example.chair1"), t("ds.example.chair2"), t("ds.example.chair3")]);
  },
};
