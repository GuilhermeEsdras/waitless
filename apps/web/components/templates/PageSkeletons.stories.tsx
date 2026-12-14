import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ComponentType } from "react";
import { useExample } from "@/design-system/example";
import { CompactCardSkeleton, ConsoleSkeleton, JoinSkeleton, PlacesSkeleton, TicketSkeleton } from "./PageSkeletons";

const meta = {
  title: "Templates/Page skeletons",
  component: PlacesSkeleton,
  parameters: { layout: "padded", controls: { disable: true } },
} satisfies Meta;

export default meta;

const loading = (Skeleton: ComponentType<{ label: string }>, width: string): StoryObj => ({
  render: function Example() {
    const t = useExample();
    return (
      <div className={`mx-auto ${width}`}>
        <Skeleton label={t("loading")} />
      </div>
    );
  },
});

export const LoadingTheDashboard = loading(PlacesSkeleton, "max-w-5xl");
export const LoadingTheConsole = loading(ConsoleSkeleton, "max-w-5xl");
export const LoadingATicket = loading(TicketSkeleton, "max-w-md");
export const LoadingTheQueue = loading(JoinSkeleton, "max-w-md");
export const LoadingACard = loading(CompactCardSkeleton, "max-w-sm");
