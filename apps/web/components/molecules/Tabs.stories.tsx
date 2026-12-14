import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import { useExample } from "@/design-system/example";
import { TabPanel, Tabs } from "./Tabs";

const meta = { title: "Molecules/Tabs", component: Tabs, parameters: { controls: { disable: true } } } satisfies Meta;

export default meta;

const VIEWS = ["waiting", "recent", "tvs"] as const;

export const Views: StoryObj = {
  render: function Example() {
    const t = useExample();
    return (
      <div className="w-80">
        <Tabs label={t("show")} defaultValue="waiting" tabs={VIEWS.map((value) => ({ value, label: t(value) }))}>
          {VIEWS.map((value) => (
            <TabPanel key={value} value={value} className="pt-4">
              {t(`${value}Body`)}
            </TabPanel>
          ))}
        </Tabs>
      </div>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    await userEvent.click(canvas.getByRole("tab", { name: t("ds.example.waiting") }));
    await userEvent.keyboard("{ArrowRight}{Enter}");
    await expect(canvas.getByRole("tab", { name: t("ds.example.recent") })).toHaveAttribute("aria-selected", "true");
    await expect(canvas.getByText(t("ds.example.recentBody"))).toBeVisible();
  },
};
