import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { ApiError } from "@/lib/api";
import { ErrorNote } from "./ErrorNote";
import { Mark, Wordmark } from "./Mark";
import { CompactCardSkeleton, TicketSkeleton } from "./Skeleton";
import { ThemeToggle } from "./ThemeToggle";

const meta = { title: "Base/Feedback" } satisfies Meta;

export default meta;

const retry = fn();

/** Errors say what happened in the visitor's language, from the API's error code. */
export const ErrorWithRetry: StoryObj = {
  render: () => <ErrorNote error={new ApiError("NETWORK")} onRetry={retry} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    await expect(retry).toHaveBeenCalled();
  },
};
export const UnknownError: StoryObj = { render: () => <ErrorNote error={new Error("anything")} /> };

export const LoadingTicket: StoryObj = {
  render: () => (
    <div className="w-80">
      <TicketSkeleton label="Loading" />
    </div>
  ),
};
export const LoadingCard: StoryObj = {
  render: () => (
    <div className="w-80">
      <CompactCardSkeleton label="Loading" />
    </div>
  ),
};

export const Logo: StoryObj = {
  render: () => (
    <div className="flex items-center gap-10 text-fg">
      <Mark className="size-16" />
      <Wordmark />
    </div>
  ),
};

export const ThemeSwitch: StoryObj = { render: () => <ThemeToggle /> };
