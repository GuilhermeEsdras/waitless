import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  theme: create({
    base: "light",
    brandTitle: "Waitless design system",
    brandUrl: "https://lab.esdras.tech/waitless",
    colorSecondary: "#2f4ae0",
  }),
});
