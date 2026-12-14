import { expect, test } from "@playwright/test";

test("the theme button survives quick presses and remembers the last one", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/waitless/status");
  const button = page.locator(".theme-toggle").first();
  const root = page.locator("html");

  // The second and third presses land while the first circle is still spreading.
  for (const theme of ["dark", "light", "dark"]) {
    await button.click();
    await expect(root).toHaveAttribute("data-theme", theme);
  }
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "dark");
  expect(errors).toEqual([]);
});
