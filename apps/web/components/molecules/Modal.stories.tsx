import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { useExample } from "@/design-system/example";
import { Field } from "./Field";
import { Modal } from "./Modal";

const meta = {
  title: "Molecules/Dialog",
  component: Modal,
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;

export const Rename: StoryObj = {
  render: function Example() {
    const t = useExample();
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="quiet" onClick={() => setOpen(true)}>
          {t("rename")}
        </Button>
        <Modal open={open} onOpenChange={setOpen} title={t("rename")} description={t("renameBody")}>
          <Field label={t("queueName")} compact>
            <Input defaultValue={t("haircut")} />
          </Field>
        </Modal>
      </>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    const button = canvas.getByRole("button", { name: t("ds.example.rename") });
    await userEvent.click(button);
    const dialog = await screen.findByRole("dialog", { name: t("ds.example.rename") });
    await expect(within(dialog).getByRole("textbox", { name: t("ds.example.queueName") })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());
  },
};
