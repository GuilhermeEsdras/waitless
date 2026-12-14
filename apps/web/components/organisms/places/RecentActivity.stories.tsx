import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExampleData } from "@/design-system/example-data";
import { RecentActivity } from "./RecentActivity";

const meta = {
  title: "Organisms/Dashboard/Recent activity",
  component: RecentActivity,
  parameters: { layout: "padded", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

export const WithFilters: StoryObj = {
  render: function Example() {
    const { organization, queue, beard } = useExampleData();
    return <RecentActivity organizationId={organization.id} queues={[queue, beard]} tick={1} />;
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await waitFor(() => expect(canvas.getByText("A037")).toBeVisible());
    await userEvent.click(canvas.getAllByRole("combobox")[1]);
    await userEvent.click(await screen.findByRole("option", { name: t("console.ticketStatusNO_SHOW") }));
    await waitFor(() => expect(canvas.queryByText("A037")).not.toBeInTheDocument());
    await waitFor(() => expect(canvas.getByText("A039")).toBeVisible());
  },
};
