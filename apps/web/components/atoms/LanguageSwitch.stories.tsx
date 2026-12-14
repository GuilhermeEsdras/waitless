import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LanguageSwitch } from "./LanguageSwitch";

const meta = { title: "Atoms/Language switch", component: LanguageSwitch } satisfies Meta<typeof LanguageSwitch>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
