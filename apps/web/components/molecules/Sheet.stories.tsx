import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Button } from "@/components/atoms/Button";
import { useExample } from "@/design-system/example";
import { Sheet } from "./Sheet";

const meta = { title: "Molecules/Sheet", component: Sheet, parameters: { controls: { disable: true } } } satisfies Meta;

export default meta;

export const Settings: StoryObj = {
  render: function Example() {
    const t = useExample();
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="quiet" onClick={() => setOpen(true)}>
          {t("settings")}
        </Button>
        <Sheet open={open} onOpenChange={setOpen} title={t("queueSettings")} description={t("haircut")}>
          <p>{t("sheetBody")}</p>
        </Sheet>
      </>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("ds.example.settings") }));
    const sheet = within(await screen.findByRole("dialog", { name: t("ds.example.queueSettings") }));
    await userEvent.click(sheet.getByRole("button", { name: t("ui.close") }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  },
};
