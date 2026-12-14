import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useExample } from "@/design-system/example";
import { PageShell } from "./PageShell";

const meta = {
  title: "Templates/Page shell",
  component: PageShell,
  parameters: { layout: "fullscreen" },
  argTypes: {
    width: { control: "inline-radio", options: ["phone", "reading", "wide"] },
    children: { control: false },
    right: { control: false },
    className: { control: false },
  },
  args: { width: "wide", customer: false, glow: false, children: null },
  render: function Example(args) {
    const t = useExample();
    return (
      <PageShell {...args}>
        <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]">{t("pageTitle")}</h1>
        <p className="mt-3 text-fg-muted">
          {t("pageBody")} {t(args.width ?? "wide")}.
        </p>
        <div className="mt-8 h-64 rounded-[var(--radius-lg)] border-2 border-dashed border-hairline" />
      </PageShell>
    );
  },
} satisfies Meta<typeof PageShell>;

export default meta;

export const Widths: StoryObj<typeof meta> = {};
export const CustomerScreen: StoryObj<typeof meta> = { args: { width: "phone", customer: true } };
