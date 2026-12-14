import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ComponentProps } from "react";
import { useExample } from "@/design-system/example";
import { Input } from "./Input";

type Args = Omit<ComponentProps<typeof Input>, "ref">;

const meta = {
  title: "Atoms/Input",
  component: Input,
  args: { disabled: false },
  render: function Example(args) {
    const t = useExample();
    return (
      <div className="w-72">
        <Input placeholder={t("haircut")} aria-label={t("queueName")} {...args} />
      </div>
    );
  },
} satisfies Meta<Args>;

export default meta;

export const Default: StoryObj<Args> = {};

export const Disabled: StoryObj<Args> = {
  args: { disabled: true },
  render: function Example(args) {
    const t = useExample();
    return (
      <div className="w-72">
        <Input {...args} aria-label={t("queueName")} defaultValue={t("haircut")} />
      </div>
    );
  },
};
