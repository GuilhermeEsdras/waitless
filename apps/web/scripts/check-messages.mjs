// Fails when en.json and pt-BR.json do not have exactly the same keys.
import { readFileSync } from "node:fs";

const keys = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
const read = (locale) =>
  new Set(keys(JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url)))));
const en = read("en");
const pt = read("pt-BR");
const missing = [
  ...[...en].filter((k) => !pt.has(k)).map((k) => `pt-BR is missing ${k}`),
  ...[...pt].filter((k) => !en.has(k)).map((k) => `en is missing ${k}`),
];
if (missing.length) {
  console.error(missing.join("\n"));
  process.exit(1);
}
console.log(`messages ok (${en.size} keys)`);
