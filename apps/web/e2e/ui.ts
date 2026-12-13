import { type Locator, type Page } from "@playwright/test";

/** Picks an option in one of our selects: the list opens at the end of the page, outside its form. */
export async function choose(page: Page, select: Locator, option: string) {
  await select.click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

/** Accepts the confirmation that is open, by the name of its button. */
export async function confirmWith(page: Page, action: string) {
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("button", { name: action, exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
}
