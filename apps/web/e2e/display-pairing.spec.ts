import { expect, test } from "@playwright/test";
import { confirmWith } from "./ui";

// A TV with no login shows a code; staff type it in the console; the TV shows the queue, keeps it
// across a reload, and goes back to a code once unpaired.

test("a TV pairs with a short code and survives a reload", async ({ page, browser }) => {
  await page.goto("new");
  await page.getByLabel("Queue name").fill("E2E clinic");
  await page.getByRole("button", { name: "Create queue" }).click();
  await expect(page.getByRole("heading", { name: "Your queue is ready" })).toBeVisible();
  await page
    .getByRole("link", { name: /console/i })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "E2E clinic" })).toBeVisible();

  const tv = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: "en-US" })).newPage();
  await tv.goto("display");
  await expect(tv.getByRole("heading", { name: "Pair this screen" })).toBeVisible();
  const code = (await tv.locator("p.font-mono").textContent())!.trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/);

  await page.getByRole("tab", { name: "TVs" }).click();
  await expect(page.getByText(new URL(tv.url()).host + "/waitless/display", { exact: true })).toBeVisible();
  await page.getByLabel("Code on the TV").fill(code.toLowerCase());
  await page.getByRole("button", { name: "Pair TV" }).click();
  await expect(page.getByText("TV paired. It shows this queue now.")).toBeVisible();
  await expect(page.getByText("TV 1", { exact: true })).toBeVisible();

  await expect(tv.getByText("Now serving")).toBeVisible();
  await tv.reload();
  await expect(tv.getByText("Now serving")).toBeVisible();
  await expect(tv.getByRole("heading", { name: "Pair this screen" })).toBeHidden();

  await page.getByRole("button", { name: "Unpair: TV 1" }).click();
  await confirmWith(page, "Unpair");
  await expect(page.getByText("TV 1", { exact: true })).toBeHidden();
  await tv.reload();
  await expect(tv.getByRole("heading", { name: "Pair this screen" })).toBeVisible();
  await expect(tv.locator("p.font-mono")).not.toHaveText(code);
});
