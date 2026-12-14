import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { LocaleFields } from "./LocaleFields";

const meta = {
  title: "Molecules/Locale fields",
  component: LocaleFields,
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;

export const LanguageAndZone: StoryObj = {
  render: function Example() {
    const [language, setLanguage] = useState("pt-BR");
    const [timeZone, setTimeZone] = useState("America/Sao_Paulo");
    return (
      <div className="grid w-[min(26rem,90vw)] gap-4">
        <LocaleFields language={language} timeZone={timeZone} onLanguage={setLanguage} onTimeZone={setTimeZone} />
      </div>
    );
  },
};
