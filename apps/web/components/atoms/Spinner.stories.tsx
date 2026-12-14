import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Spinner } from "./Spinner";

const meta = { title: "Atoms/Spinner", component: Spinner } satisfies Meta<typeof Spinner>;

export default meta;

export const Default: StoryObj<typeof meta> = { args: { className: "size-6" } };
export const Sizes: StoryObj<typeof meta> = {
  render: () => (
    <div className="flex items-center gap-6">
      <Spinner />
      <Spinner className="size-6" />
      <Spinner className="size-10" />
    </div>
  ),
};
