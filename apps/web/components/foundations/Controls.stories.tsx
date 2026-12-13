import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { Spinner } from "@/components/Spinner";

type Args = { label: string; kind: "primary" | "quiet"; busy: boolean; disabled: boolean; onClick: () => void };

const meta = {
  title: "Base/Button",
  parameters: {
    docs: {
      description: {
        component: "`btn btn-primary` for the one main action on a screen, `btn btn-quiet` for the rest.",
      },
    },
  },
  argTypes: { kind: { control: "inline-radio", options: ["primary", "quiet"] } },
  args: { label: "Call next", kind: "primary", busy: false, disabled: false, onClick: fn() },
  render: ({ label, kind, busy, disabled, onClick }) => (
    <button type="button" className={`btn btn-${kind}`} disabled={disabled || busy} aria-busy={busy} onClick={onClick}>
      {busy && <Spinner />}
      {label}
    </button>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Primary: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Call next" });
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledOnce();
    // Touch targets are at least 44 px.
    await expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
};
export const Quiet: Story = { args: { kind: "quiet", label: "Pause queue" } };
export const Busy: Story = { args: { busy: true, label: "Saving" } };
export const Disabled: Story = { args: { disabled: true } };

export const Field: StoryObj = {
  render: () => (
    <label className="grid w-72 gap-2">
      <span className="font-medium">Queue name</span>
      <input className="field" placeholder="Haircut" />
    </label>
  ),
};
