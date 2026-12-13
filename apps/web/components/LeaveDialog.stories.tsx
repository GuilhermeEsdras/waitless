import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor } from "storybook/test";
import { LeaveDialog } from "./LeaveDialog";

const meta = {
  title: "Queue/Leave the line",
  component: LeaveDialog,
  args: { busy: false, onLeave: fn() },
} satisfies Meta<typeof LeaveDialog>;

export default meta;

export const AsksFirst: StoryObj<typeof meta> = {
  play: async ({ args, canvas, userEvent }) => {
    const leave = canvas.getByRole("button", { name: "Leave the line" });
    await userEvent.click(leave);
    await userEvent.click(canvas.getByRole("button", { name: "Stay in line" }));
    await waitFor(() => expect(canvas.queryByRole("dialog")).not.toBeInTheDocument());
    await expect(args.onLeave).not.toHaveBeenCalled();

    await userEvent.click(leave);
    const dialog = await canvas.findByRole("dialog", { name: "Leave the line?" });
    await userEvent.click(dialog.querySelector<HTMLButtonElement>(".btn-danger")!);
    await expect(args.onLeave).toHaveBeenCalledOnce();
  },
};
