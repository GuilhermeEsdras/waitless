import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import ConsolePage from "@/app/console/[code]/page";
import PairDisplayPage from "@/app/display/page";
import { Board } from "@/components/organisms/console/Board";

const meta = {
  title: "Pages/Staff",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true }, wholeScreen: true },
} satisfies Meta;

export default meta;

export const StaffConsole: StoryObj = {
  parameters: { nextjs: { navigation: { segments: [["code", "BRB7K2"]] } } },
  render: () => <ConsolePage />,
};

/** Only for the tests: the next person in line takes the stage. */
export const CallsTheNextPerson: StoryObj = {
  ...StaffConsole,
  tags: ["!dev"],
  play: async ({ canvas, userEvent, globals }) => {
    const t = storyTranslator(globals);
    const stage = () => canvas.getByRole("region", { name: new RegExp(t("console.nowServing")) });
    await waitFor(() => expect(stage()).toHaveTextContent("A041"));
    await userEvent.click(canvas.getByRole("button", { name: new RegExp(`^${t("console.callNext")}`) }));
    await waitFor(() => expect(stage()).toHaveTextContent("A042"));
  },
};

export const TVBoard: StoryObj = { name: "TV board", render: () => <Board code="BRB7K2" /> };

export const WaitingForACode: StoryObj = {
  parameters: { demo: { unpaired: true } },
  render: () => <PairDisplayPage />,
};
