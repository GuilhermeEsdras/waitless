import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { AddButton } from "./AddButton";

const meta = {
  title: "Molecules/Add button",
  component: AddButton,
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;

const add = fn(async () => {});

export const AddAQueue: StoryObj = {
  render: function Example() {
    const t = useExample();
    return (
      <AddButton
        label={t("addQueue")}
        field={t("queueName")}
        placeholder={t("beard")}
        hint={t("addHint")}
        onAdd={add}
      />
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    const label = { name: t("ds.example.addQueue") };
    add.mockClear();
    await userEvent.click(canvas.getByRole("button", label));
    const dialog = within(await screen.findByRole("dialog", label));
    await userEvent.type(dialog.getByRole("textbox", { name: t("ds.example.queueName") }), "VIP{Enter}");
    await expect(add).toHaveBeenCalledWith("VIP");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  },
};
