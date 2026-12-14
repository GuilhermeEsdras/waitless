import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Button } from "@/components/atoms/Button";
import { useExample } from "@/design-system/example";
import { useConfirm } from "./Confirm";
import { ConfirmDialog } from "./ConfirmDialog";

const meta = {
  title: "Molecules/Confirmation",
  component: ConfirmDialog,
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;

const answered = fn();

export const DeleteAQueue: StoryObj = {
  render: function Example() {
    const t = useExample();
    const confirm = useConfirm();
    return (
      <Button
        variant="quiet"
        onClick={async () =>
          answered(
            await confirm({ title: t("deleteTitle"), body: t("deleteBody"), action: t("deleteQueue"), danger: true }),
          )
        }
      >
        {t("deleteQueue")}
      </Button>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    answered.mockClear();
    const button = canvas.getByRole("button", { name: t("ds.example.deleteQueue") });

    await userEvent.click(button);
    // The safe answer has the focus, and Escape means no.
    const cancel = within(await screen.findByRole("alertdialog")).getByRole("button", { name: t("ds.example.cancel") });
    await waitFor(() => expect(cancel).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(answered).toHaveBeenLastCalledWith(false));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());

    await userEvent.click(button);
    const dialog = within(await screen.findByRole("alertdialog", { name: t("ds.example.deleteTitle") }));
    await userEvent.click(dialog.getByRole("button", { name: t("ds.example.deleteQueue") }));
    await waitFor(() => expect(answered).toHaveBeenLastCalledWith(true));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  },
};
