import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

// Keep Metro's module graph inside the app, independent of Next.js and its React version.
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const write = (name, data) => writeFileSync("generated/" + name + ".json", JSON.stringify(data, null, 2) + "\n");
mkdirSync("generated", { recursive: true });
copyFileSync("../../docs/brand/assets/icon-512.png", "generated/icon.png");
const { color, semantic, radius } = read("../../design/tokens.json");
for (const mode of ["light", "dark"]) {
  const palette = {};
  for (const [name, value] of Object.entries(semantic[mode])) {
    const ref = /^\{color\.(\w+)\}$/.exec(value);
    palette[name] = ref ? color[ref[1]].value : value;
  }
  write(mode, {
    ...palette,
    cobalt: color.cobalt.value,
    white: color.white.value,
    corner: parseInt(radius.md),
    ticket: parseInt(radius.ticket),
  });
}
for (const locale of ["en", "pt-BR"]) {
  const { mobile, common, ticket, join, errors } = read("../web/messages/" + locale + ".json");
  write(locale, { mobile, common, ticket, join, errors });
}
