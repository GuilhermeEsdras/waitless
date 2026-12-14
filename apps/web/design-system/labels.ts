/**
 * The key of a sidebar name in the messages. Storybook turns `NextUp` into "Next Up"; the product
 * writes in sentence case, so both find "Next up".
 */
export const labelKey = (name: string, names: Record<string, string>) =>
  name in names ? name : name.charAt(0) + name.slice(1).toLowerCase();
