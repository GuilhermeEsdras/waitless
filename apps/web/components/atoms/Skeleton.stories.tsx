import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useExample } from "@/design-system/example";
import { SkeletonArea } from "./Skeleton";

const meta = {
  title: "Atoms/Skeleton",
  component: SkeletonArea,
  argTypes: { children: { control: false }, label: { control: false } },
} satisfies Meta;

export default meta;

export const Shapes: StoryObj = {
  render: function Example() {
    const t = useExample();
    return (
      <SkeletonArea label={t("loading")} className="grid w-72 gap-4">
        <div className="sk h-9 w-48" />
        <div className="sk h-4 w-full" />
        <div className="sk h-4 w-2/3" />
        <div className="sk sk-pill mt-2 h-12 w-40" />
      </SkeletonArea>
    );
  },
};
