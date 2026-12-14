import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { useExampleData } from "@/design-system/example-data";
import { OtherDesks } from "./Stage";

const meta = {
  title: "Organisms/Console/Other desks",
  component: OtherDesks,
  parameters: { layout: "padded", controls: { disable: true } },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-2xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

const act = fn();

export const InService: StoryObj = {
  name: "Serving",
  render: function Example() {
    const t = useExample();
    const { called } = useExampleData();
    const at = (number: string, desk: string | null) => ({ ...called[0], number, desk });
    return (
      <OtherDesks
        tickets={[at("A039", t("chair1")), at("A040", t("room")), at("A038", null)]}
        busyAction={null}
        onAct={act}
      />
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    act.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: `${t("console.served")}: A039` }));
    await expect(act).toHaveBeenCalledWith("A039", "serve");
  },
};
