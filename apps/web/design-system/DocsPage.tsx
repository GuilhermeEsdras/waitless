import { Canvas, Controls, DocsContext, Unstyled, useOf } from "@storybook/addon-docs/blocks";
import { useMessages, useTranslations } from "next-intl";
import { useContext } from "react";
import { labelKey } from "./labels";
import { REPOSITORY } from "./links";

/** The page of every component: what it is, when to use it, when not to, and each state running live. */
export function DocsPage() {
  const { preparedMeta } = useOf("meta", ["meta"]);
  // Stories that only exist for the tests are left out.
  const stories = useContext(DocsContext)
    .componentStories()
    .filter((story) => story.tags?.includes("autodocs"));
  const t = useTranslations("ds.docs");
  const tc = useTranslations("ds.component");
  const names = useMessages().ds.sidebar;
  const name = (key: string) => names[labelKey(key, names) as keyof typeof names] ?? key;
  const [level, ...path] = preparedMeta.title.split("/");
  const component = path.at(-1)!;
  const [first, ...rest] = stories;

  return (
    <>
      <Unstyled>
        <header className="ds-doc-head">
          <p className="ds-doc-level">{t(`level.${level}` as "level.Atoms")}</p>
          <h1>{name(component)}</h1>
          <p className="ds-doc-about">{tc(`${component}.about` as "Button.about")}</p>
          <dl className="ds-doc-when">
            <div>
              <dt>{t("use")}</dt>
              <dd>{tc(`${component}.use` as "Button.use")}</dd>
            </div>
            <div data-avoid>
              <dt>{t("avoid")}</dt>
              <dd>{tc(`${component}.avoid` as "Button.avoid")}</dd>
            </div>
          </dl>
        </header>
      </Unstyled>
      <Canvas of={first.moduleExport} />
      <div className="overflow-x-auto" role="region" aria-label={t("props")}>
        <Controls of={first.moduleExport} />
      </div>
      {rest.length > 0 && (
        <Unstyled>
          <h2 className="ds-doc-more">{t("more")}</h2>
        </Unstyled>
      )}
      {rest.map((story) => (
        <section key={story.id}>
          <Unstyled>
            <h3 className="ds-doc-story">{name(story.name)}</h3>
          </Unstyled>
          <Canvas of={story.moduleExport} />
        </section>
      ))}
      <Unstyled>
        <p className="ds-doc-source">
          <a
            href={`${REPOSITORY}/tree/main/apps/web/components/${level.toLowerCase()}`}
            target="_blank"
            rel="noreferrer"
          >
            {t("source")}
          </a>
        </p>
      </Unstyled>
    </>
  );
}
