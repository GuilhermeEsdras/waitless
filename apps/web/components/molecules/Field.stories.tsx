import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Input } from "@/components/atoms/Input";
import { useExample } from "@/design-system/example";
import { Field } from "./Field";

const meta = {
  title: "Molecules/Field",
  component: Field,
  argTypes: { label: { control: false }, hint: { control: false }, children: { control: false } },
  args: { compact: false, label: "", children: null },
  render: function Example({ compact }) {
    const t = useExample();
    return (
      <Field label={t("queueName")} compact={compact} className="w-72">
        <Input placeholder={t("haircut")} />
      </Field>
    );
  },
} satisfies Meta<typeof Field>;

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent, globals }) => {
    const label = storyTranslator(globals)("ds.example.queueName");
    await userEvent.click(canvas.getByText(label));
    await expect(canvas.getByRole("textbox", { name: label })).toHaveFocus();
  },
};

export const WithHint: StoryObj<typeof meta> = {
  render: function Example({ compact }) {
    const t = useExample();
    return (
      <Field label={t("queueName")} hint={t("queueHint")} compact={compact} className="w-72">
        <Input placeholder={t("haircut")} />
      </Field>
    );
  },
};

export const Compact: StoryObj<typeof meta> = { args: { compact: true } };
