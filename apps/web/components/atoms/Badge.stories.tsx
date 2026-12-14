import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useExample } from "@/design-system/example";
import { Badge } from "./Badge";

const meta = {
  title: "Atoms/Badge",
  component: Badge,
  argTypes: {
    tone: { control: "inline-radio", options: ["accent", "danger", "neutral", "muted", "solid"] },
    children: { control: "text" },
  },
  args: { tone: "neutral", mono: false, children: null },
  render: function Example({ children, ...args }) {
    const t = useExample();
    return <Badge {...args}>{children ?? t("paused")}</Badge>;
  },
} satisfies Meta<typeof Badge>;

export default meta;

export const Default: StoryObj<typeof meta> = {};

export const Tones: StoryObj<typeof meta> = {
  render: function Example() {
    const t = useExample();
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone="accent">{t("live")}</Badge>
        <Badge tone="danger">{t("suspended")}</Badge>
        <Badge tone="neutral">{t("paused")}</Badge>
        <Badge tone="muted">{t("served")}</Badge>
        <Badge tone="solid">{t("admin")}</Badge>
        <Badge mono>BRB7K2</Badge>
      </div>
    );
  },
};
