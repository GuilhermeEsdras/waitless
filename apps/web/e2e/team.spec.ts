import { expect, test } from "@playwright/test";
import { linkFromEmail, signIn, uniqueEmail } from "./mail";

// The owner brings a barber onto the team by email. The barber joins from the link, signed in by
// it, and can run the line but not change the place.

test("an invited staff member joins from the email and runs the line", async ({ page, request, browser }) => {
  await signIn(page, request, uniqueEmail("owner"));
  await page.getByLabel("Business name").fill("E2E Team Barbers");
  await page.getByLabel("First queue").fill("Walk-ins");
  await page.getByRole("button", { name: "Open my place" }).click();
  await expect(page.getByRole("heading", { name: "E2E Team Barbers" })).toBeVisible();

  await page.getByRole("link", { name: "Team" }).click();
  await expect(page.getByRole("heading", { name: "Team" })).toBeVisible();
  const barber = uniqueEmail("barber");
  await page.getByLabel("Email").fill(barber);
  await page.getByRole("radio", { name: /Staff/ }).check();
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByText(`Invite sent to ${barber}.`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Waiting to join" })).toBeVisible();

  // The barber opens the link on their own phone, with no account yet.
  const phone = await (await browser.newContext({ locale: "en-US" })).newPage();
  await phone.goto(await linkFromEmail(request, barber, "/invite#token="));
  await expect(phone.getByRole("heading", { name: "Join E2E Team Barbers" })).toBeVisible();
  await expect(phone.getByText("invited you to the team as staff")).toBeVisible();
  await phone.getByRole("button", { name: "Join the team" }).click();

  await expect(phone).toHaveURL(/\/waitless\/app$/);
  await expect(phone.getByRole("heading", { name: "E2E Team Barbers" })).toBeVisible();
  await expect(phone.getByText("You're on the staff here.")).toBeVisible();
  await expect(phone.getByRole("button", { name: "Add a queue" })).toHaveCount(0);
  await phone.getByRole("link", { name: "Open console" }).click();
  await phone.getByLabel("Add a walk-in").fill("Rafa");
  await phone.getByRole("button", { name: "Add", exact: true }).click();
  await phone.getByRole("button", { name: /Call next · A001/ }).click();
  await expect(phone.getByRole("heading", { name: "Now serving" })).toBeVisible();

  // The same link does nothing the second time.
  await page.reload();
  await expect(page.getByText(barber, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Waiting to join" })).toBeHidden();
});
