import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Initials } from "./Initials";

const meta = {
  title: "Atoms/Initials",
  component: Initials,
  args: { name: "Marina Duarte" },
} satisfies Meta<typeof Initials>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
export const Names: StoryObj<typeof meta> = {
  render: () => (
    <ul className="grid gap-4">
      {["Marina Duarte", "Hugo", "bruno@example.com", "Maximiliano Bartolomeu de Albuquerque"].map((name) => (
        <li key={name} className="flex items-center gap-3">
          <Initials name={name} />
          {name}
        </li>
      ))}
    </ul>
  ),
};
