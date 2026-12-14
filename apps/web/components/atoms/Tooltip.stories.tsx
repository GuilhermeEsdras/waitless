import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { IconButton } from "./IconButton";
import { PencilSimpleIcon } from "./icons";
import { Tooltip } from "./Tooltip";

const meta = {
  title: "Atoms/Tooltip",
  component: Tooltip,
  argTypes: { children: { control: false }, label: { control: false } },
} satisfies Meta;

export default meta;

export const Default: StoryObj = {
  render: function Example() {
    const t = useExample();
    return (
      <Tooltip label={t("rename")}>
        <IconButton label={t("rename")}>
          <PencilSimpleIcon size={20} />
        </IconButton>
      </Tooltip>
    );
  },
  play: async ({ userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.tab();
    await waitFor(() => expect(screen.getByText(t("ds.example.rename"))).toBeVisible());
  },
};
