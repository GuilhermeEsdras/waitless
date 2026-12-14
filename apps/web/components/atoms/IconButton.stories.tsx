import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { useExample } from "@/design-system/example";
import { IconButton } from "./IconButton";
import { PencilSimpleIcon, TrashIcon } from "./icons";

const meta = {
  title: "Atoms/Icon button",
  component: IconButton,
  argTypes: { children: { control: false } },
  args: { label: "", children: null, danger: false, busy: false, disabled: false, onClick: fn() },
  render: function Example(args) {
    const t = useExample();
    return (
      <IconButton {...args} label={args.label || t("rename")}>
        <PencilSimpleIcon size={20} />
      </IconButton>
    );
  },
} satisfies Meta<typeof IconButton>;

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button").getBoundingClientRect();
    await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  },
};

export const Danger: StoryObj<typeof meta> = {
  args: { danger: true },
  render: function Example(args) {
    const t = useExample();
    return (
      <IconButton {...args} label={t("deleteQueue")}>
        <TrashIcon size={20} />
      </IconButton>
    );
  },
};

export const Busy: StoryObj<typeof meta> = { args: { busy: true } };
