import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor, within } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { LeaveDialog } from "./LeaveDialog";

const meta = {
  title: "Molecules/Leave dialog",
  component: LeaveDialog,
  args: { busy: false, onLeave: fn() },
} satisfies Meta<typeof LeaveDialog>;

export default meta;

export const AsksFirst: StoryObj<typeof meta> = {
  play: async ({ args, canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    args.onLeave.mockClear();
    const leave = canvas.getByRole("button", { name: t("ticket.leave") });
    await userEvent.click(leave);
    await userEvent.click(canvas.getByRole("button", { name: t("ticket.stay") }));
    await waitFor(() => expect(canvas.queryByRole("dialog")).not.toBeInTheDocument());
    await expect(args.onLeave).not.toHaveBeenCalled();

    await userEvent.click(leave);
    const dialog = await canvas.findByRole("dialog", { name: t("ticket.leaveTitle") });
    await userEvent.click(within(dialog).getByRole("button", { name: t("ticket.leave") }));
    await expect(args.onLeave).toHaveBeenCalledOnce();
  },
};
