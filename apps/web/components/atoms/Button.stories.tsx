import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { Button, ButtonLink, type ButtonProps } from "./Button";
import { CheckIcon, PauseIcon, TrashIcon } from "./icons";

type Args = Omit<ButtonProps, "ref">;

const meta = {
  title: "Atoms/Button",
  component: Button,
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "quiet", "danger", "ink"] },
    size: { control: "inline-radio", options: ["lg", "md", "sm", "xs"] },
    icon: { control: false },
    children: { control: "text" },
  },
  args: { variant: "primary", size: "md", busy: false, disabled: false, onClick: fn() },
  render: function Example({ children, ...args }) {
    const t = useExample();
    return <Button {...args}>{children ?? t("callNext")}</Button>;
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Primary: Story = {
  play: async ({ args, canvas, userEvent, globals }) => {
    const button = canvas.getByRole("button", { name: storyTranslator(globals)("ds.example.callNext") });
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalled();
    // Touch targets are at least 44 px.
    await expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
};

export const Quiet: Story = {
  args: { variant: "quiet", icon: <PauseIcon size={20} /> },
  render: function Example(args) {
    const t = useExample();
    return <Button {...args}>{t("pauseQueue")}</Button>;
  },
};

export const Danger: Story = {
  args: { variant: "danger", icon: <TrashIcon size={20} /> },
  render: function Example(args) {
    const t = useExample();
    return <Button {...args}>{t("deleteQueue")}</Button>;
  },
};

export const OnDark: Story = {
  args: { variant: "ink" },
  render: function Example(args) {
    const t = useExample();
    return (
      <div className="stage">
        <div className="stage-top">
          <Button {...args}>{t("callNext")}</Button>
        </div>
      </div>
    );
  },
};

export const Sizes: Story = {
  render: function Example(args) {
    const t = useExample();
    return (
      <div className="flex flex-wrap items-center gap-3">
        {(["lg", "md", "sm", "xs"] as const).map((size) => (
          <Button key={size} {...args} size={size} variant="quiet">
            {t("callNext")}
          </Button>
        ))}
      </div>
    );
  },
};

export const Busy: Story = {
  args: { busy: true, icon: <CheckIcon size={20} /> },
  render: function Example(args) {
    const t = useExample();
    return <Button {...args}>{t("saving")}</Button>;
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toBeDisabled();
    await expect(canvas.getByRole("button")).toHaveAttribute("aria-busy", "true");
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const AsALink: Story = {
  name: "As a link",
  render: function Example({ variant, size }) {
    const t = useExample();
    return (
      <ButtonLink href="/app" variant={variant} size={size}>
        {t("settings")}{" "}
        <span className="arrow" aria-hidden>
          →
        </span>
      </ButtonLink>
    );
  },
};
