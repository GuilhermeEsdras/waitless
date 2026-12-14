import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { toast } from "sonner";
import { expect, screen } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { Button } from "@/components/atoms/Button";
import { useExample } from "@/design-system/example";

const meta = { title: "Molecules/Toast", parameters: { controls: { disable: true } } } satisfies Meta;

export default meta;

export const AfterAnAction: StoryObj = {
  render: function Example() {
    const t = useExample();
    return (
      <Button variant="quiet" onClick={() => toast.success(t("pausedToast"))}>
        {t("pauseQueue")}
      </Button>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("ds.example.pauseQueue") }));
    await expect((await screen.findAllByText(t("ds.example.pausedToast")))[0]).toBeInTheDocument();
  },
};
