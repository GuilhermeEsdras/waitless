import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { toast } from "sonner";
import { expect, fn, screen, waitFor, within } from "storybook/test";
import { useConfirm } from "./Confirm";
import { GearSixIcon, PencilSimpleIcon, TrashIcon } from "./icons";
import { Menu, MenuItem, MenuSeparator } from "./Menu";
import { Modal } from "./Modal";
import { Sheet } from "./Sheet";
import { Tooltip } from "./Tooltip";

const meta = {
  title: "Base/Overlays",
  parameters: {
    docs: {
      description: {
        component:
          "Things that open over the page. Focus goes in, stays in and comes back to the button; Escape always closes.",
      },
    },
  },
} satisfies Meta;

export default meta;

const settings = fn();

export const ActionsMenu: StoryObj = {
  render: () => (
    <Menu
      trigger={
        <button type="button" className="btn btn-quiet">
          More
        </button>
      }
    >
      <MenuItem icon={<GearSixIcon size={20} />} onSelect={settings}>
        Queue settings
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<TrashIcon size={20} />} danger onSelect={() => {}}>
        Delete queue
      </MenuItem>
    </Menu>
  ),
  play: async ({ canvas, userEvent }) => {
    settings.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "More" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Queue settings" }));
    await expect(settings).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  },
};

const answered = fn();

function DeleteButton() {
  const confirm = useConfirm();
  return (
    <button
      type="button"
      className="btn btn-quiet"
      onClick={async () =>
        answered(
          await confirm({
            title: "Delete Haircut?",
            body: "Its code stops working, and anyone still waiting sees the queue as closed.",
            action: "Delete queue",
            danger: true,
          }),
        )
      }
    >
      Delete queue
    </button>
  );
}

export const Confirmation: StoryObj = {
  render: () => <DeleteButton />,
  play: async ({ canvas, userEvent }) => {
    answered.mockClear();
    const button = canvas.getByRole("button", { name: "Delete queue" });

    await userEvent.click(button);
    // The safe answer has the focus, and Escape means no.
    const cancel = within(await screen.findByRole("alertdialog")).getByRole("button", { name: /Cancel|Cancelar/ });
    await waitFor(() => expect(cancel).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(answered).toHaveBeenLastCalledWith(false));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());

    await userEvent.click(button);
    const dialog = within(await screen.findByRole("alertdialog", { name: "Delete Haircut?" }));
    await userEvent.click(dialog.getByRole("button", { name: "Delete queue" }));
    await waitFor(() => expect(answered).toHaveBeenLastCalledWith(true));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  },
};

function RenameModal() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={() => setOpen(true)}>
        Rename
      </button>
      <Modal open={open} onOpenChange={setOpen} title="Rename" description="Customers see this name on the poster.">
        <label className="grid gap-1.5">
          <span className="text-sm font-medium">Name</span>
          <input className="field" defaultValue="Barbearia do Zé" />
        </label>
      </Modal>
    </>
  );
}

export const Dialog: StoryObj = {
  render: () => <RenameModal />,
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Rename" });
    await userEvent.click(button);
    const dialog = await screen.findByRole("dialog", { name: "Rename" });
    await expect(within(dialog).getByRole("textbox", { name: "Name" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());
  },
};

function SettingsSheet() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={() => setOpen(true)}>
        Settings
      </button>
      <Sheet open={open} onOpenChange={setOpen} title="Queue settings" description="Haircut">
        <p>Slides from the side on wide screens and from the bottom on phones, where you can drag it down.</p>
      </Sheet>
    </>
  );
}

export const SideSheet: StoryObj = {
  render: () => <SettingsSheet />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Settings" }));
    const sheet = within(await screen.findByRole("dialog", { name: "Queue settings" }));
    await userEvent.click(sheet.getByRole("button", { name: /Close|Fechar/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  },
};

export const Toast: StoryObj = {
  render: () => (
    <button
      type="button"
      className="btn btn-quiet"
      onClick={() => toast.success("Haircut paused. Everyone keeps their place.")}
    >
      Pause queue
    </button>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Pause queue" }));
    await expect(await screen.findByText("Haircut paused. Everyone keeps their place.")).toBeInTheDocument();
  },
};

export const IconButtonHint: StoryObj = {
  render: () => (
    <Tooltip label="Rename">
      <button type="button" className="icon-btn" aria-label="Rename">
        <PencilSimpleIcon size={20} />
      </button>
    </Tooltip>
  ),
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button", { name: "Rename" }).getBoundingClientRect();
    await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  },
};
