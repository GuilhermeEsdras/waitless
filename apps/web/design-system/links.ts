import { SELECT_STORY } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";

export const REPOSITORY = "https://github.com/GuilhermeEsdras/waitless";

/** Props for a link to another page of the design system. It works with a press, a new tab and no script. */
export const storyLink = (path: `${"docs" | "story"}/${string}`) => {
  const [viewMode, storyId] = path.split("/");
  return {
    href: `./index.html?path=/${path}`,
    target: "_top",
    onClick: (event: React.MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      addons.getChannel().emit(SELECT_STORY, { storyId, viewMode });
    },
  };
};
