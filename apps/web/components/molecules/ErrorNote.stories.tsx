import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { ApiError } from "@/lib/api";
import { ErrorNote } from "./ErrorNote";

const meta = {
  title: "Molecules/Error note",
  component: ErrorNote,
  argTypes: { error: { control: false } },
} satisfies Meta<typeof ErrorNote>;

export default meta;

/** Errors say what happened in the visitor's language, from the API's error code. */
export const WithRetry: StoryObj<typeof meta> = {
  args: { error: new ApiError("NETWORK"), onRetry: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};
export const Unknown: StoryObj<typeof meta> = { args: { error: new Error("anything") } };
