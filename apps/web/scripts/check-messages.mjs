// Fails when a pair of message files does not have exactly the same keys: the product's copy and the
// design system's.
import { readFileSync } from "node:fs";

const keys = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
let failed = false;

for (const folder of ["messages", "design-system/messages"]) {
  const read = (locale) =>
    new Set(keys(JSON.parse(readFileSync(new URL(`../${folder}/${locale}.json`, import.meta.url)))));
  const en = read("en");
  const pt = read("pt-BR");
  const missing = [
    ...[...en].filter((k) => !pt.has(k)).map((k) => `${folder}: pt-BR is missing ${k}`),
    ...[...pt].filter((k) => !en.has(k)).map((k) => `${folder}: en is missing ${k}`),
  ];
  if (missing.length) {
    console.error(missing.join("\n"));
    failed = true;
  } else console.log(`${folder} ok (${en.size} keys)`);
}
if (failed) process.exit(1);
