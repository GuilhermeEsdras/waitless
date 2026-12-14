import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Button } from "@/components/atoms/Button";
import { GearSixIcon, TrashIcon } from "@/components/atoms/icons";
import { useExample } from "@/design-system/example";
import { Menu, MenuItem, MenuSeparator } from "./Menu";

const meta = { title: "Molecules/Menu", component: Menu, parameters: { controls: { disable: true } } } satisfies Meta;

export default meta;

const settings = fn();

export const Actions: StoryObj = {
  render: function Example() {
    const t = useExample();
    return (
      <Menu trigger={<Button variant="quiet">{t("more")}</Button>}>
        <MenuItem icon={<GearSixIcon size={20} />} onSelect={settings}>
          {t("queueSettings")}
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={<TrashIcon size={20} />} danger onSelect={() => {}}>
          {t("deleteQueue")}
        </MenuItem>
      </Menu>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    settings.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: t("ds.example.more") }));
    await userEvent.click(await screen.findByRole("menuitem", { name: t("ds.example.queueSettings") }));
    await expect(settings).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  },
};
