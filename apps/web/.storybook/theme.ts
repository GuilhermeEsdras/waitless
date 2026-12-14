import { create } from "storybook/theming/create";
import tokens from "../../../design/tokens.json";

const { color, semantic, radius } = tokens;

const look = (base: "light" | "dark") => {
  const dark = base === "dark";
  const { hairline, fgMuted } = dark ? semantic.dark : { hairline: color.fog.value, fgMuted: color.graphite.value };
  const bg = dark ? color.ink.value : color.snow.value;
  const surface = dark ? semantic.dark.surface : color.white.value;
  const text = dark ? color.snow.value : color.ink.value;
  const accent = dark ? color.cobaltLift.value : color.cobalt.value;
  return create({
    base,
    brandTitle: "waitless",
    brandUrl: "https://lab.esdras.tech/waitless",
    brandTarget: "_blank",
    fontBase: '"Instrument Sans Variable", system-ui, sans-serif',
    fontCode: '"Geist Mono Variable", ui-monospace, monospace',
    colorPrimary: accent,
    colorSecondary: accent,
    appBg: bg,
    appContentBg: bg,
    appPreviewBg: bg,
    appHoverBg: hairline,
    appBorderColor: hairline,
    appBorderRadius: Number.parseInt(radius.md, 10),
    textColor: text,
    textInverseColor: bg,
    textMutedColor: fgMuted,
    barBg: bg,
    barTextColor: fgMuted,
    barHoverColor: text,
    barSelectedColor: accent,
    buttonBg: surface,
    buttonBorder: hairline,
    booleanBg: hairline,
    booleanSelectedBg: surface,
    inputBg: surface,
    inputBorder: hairline,
    inputTextColor: text,
    inputBorderRadius: Number.parseInt(radius.sm, 10),
  });
};

/** Storybook's own interface in the Waitless colors, read from `design/tokens.json`. */
export const themes = { light: look("light"), dark: look("dark") };
