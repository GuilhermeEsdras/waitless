import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";
import { storyTranslator } from "@/.storybook/i18n";
import PlacesPage from "@/app/app/page";
import TeamPage from "@/app/app/team/page";
import NewQueuePage from "@/app/new/page";
import PosterPage from "@/app/poster/[code]/page";
import SignInPage from "@/app/signin/page";

const meta = {
  title: "Pages/Business",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen", controls: { disable: true }, wholeScreen: true },
} satisfies Meta;

export default meta;

export const OwnerDashboard: StoryObj = {
  render: () => <PlacesPage />,
  play: async ({ canvas, globals }) => {
    const t = storyTranslator(globals);
    await waitFor(() => expect(canvas.getByRole("heading", { name: t("ds.example.haircut") })).toBeVisible());
  },
};
export const FirstVisit: StoryObj = { parameters: { demo: { firstVisit: true } }, render: () => <PlacesPage /> };
export const Team: StoryObj = { render: () => <TeamPage /> };
export const Poster: StoryObj = {
  parameters: { nextjs: { navigation: { segments: [["code", "BRB7K2"]] } } },
  render: () => <PosterPage />,
};
export const CreateAQueue: StoryObj = { parameters: { demo: { signedOut: true } }, render: () => <NewQueuePage /> };
export const SignIn: StoryObj = { parameters: { demo: { signedOut: true } }, render: () => <SignInPage /> };
