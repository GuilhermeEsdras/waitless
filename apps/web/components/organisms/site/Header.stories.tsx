import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Header } from "./Header";

const meta = {
  title: "Organisms/Site/Header",
  component: Header,
  parameters: { layout: "fullscreen", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="min-h-40">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

export const Full: StoryObj = { render: () => <Header /> };
/** People in a line never need an account, so theirs has no menu. */
export const CustomerScreen: StoryObj = { render: () => <Header account={false} menu={false} /> };
