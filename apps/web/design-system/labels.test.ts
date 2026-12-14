// @vitest-environment node
import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadCsf } from "storybook/internal/csf-tools";
import { describe, expect, it } from "vitest";
import { labelKey } from "./labels";
import en from "./messages/en.json";

const root = resolve(import.meta.dirname, "..");
const files = globSync("{design-system,components}/**/*.stories.tsx", { cwd: root });

// check:messages makes sure Portuguese has every key English has.
const names: Record<string, string> = en.sidebar;
const components: Record<string, unknown> = en.component;

describe.each(files)("%s", (file) => {
  const csf = loadCsf(readFileSync(resolve(root, file), "utf8"), { makeTitle: (title) => title }).parse();
  const title = csf.meta.title!;

  it("has a name in the sidebar for the component and each story", () => {
    const shown = csf.stories.filter((story) => !story.tags?.includes("!dev")).map((story) => story.name!);
    const missing = [...title.split("/"), ...shown].filter((name) => !(labelKey(name, names) in names));
    expect(missing).toEqual([]);
  });

  it.runIf(/^(Atoms|Molecules|Organisms|Templates)\//.test(title))("says what it is for and when to avoid it", () => {
    expect(components).toHaveProperty([title.split("/").at(-1)!]);
  });
});
