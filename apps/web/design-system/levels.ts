const count = (files: Record<string, unknown>) =>
  Object.keys(files).filter((file) => !/\.(stories|test)\./.test(file)).length;

/** The five levels, counted from the folders, so the numbers on screen are always true. */
export const LEVELS = [
  {
    key: "atoms",
    name: "Atoms",
    count: count(import.meta.glob("../components/atoms/*.tsx")),
    path: "docs/atoms-button--docs",
  },
  {
    key: "molecules",
    name: "Molecules",
    count: count(import.meta.glob("../components/molecules/*.tsx")),
    path: "docs/molecules-ticket--docs",
  },
  {
    key: "organisms",
    name: "Organisms",
    count: count(import.meta.glob("../components/organisms/**/*.tsx")),
    path: "docs/organisms-console-stage--docs",
  },
  {
    key: "templates",
    name: "Templates",
    count: count(import.meta.glob("../components/templates/**/*.tsx")),
    path: "docs/templates-page-shell--docs",
  },
  {
    key: "pages",
    name: "Pages",
    count: count(import.meta.glob("../app/**/page.tsx")),
    path: "story/pages-customer--ticket-waiting",
  },
] as const;
