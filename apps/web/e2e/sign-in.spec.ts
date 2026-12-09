import { expect, test } from "@playwright/test";
import { linkFromEmail } from "./mail";

// Sign-in by email link, end to end: the API sends a real email over SMTP to Mailpit
// (infra/compose.yaml), and the test follows the link from that inbox like a person would.

test("an owner signs in with the link from their email and signs out", async ({ page, request }) => {
  const email = `owner-${Date.now()}@example.com`;

  await page.goto("signin");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();

  const link = await linkFromEmail(request, email);
  await page.goto(link);

  await expect(page).toHaveURL(/\/waitless\/app$/);
  await page.goto("account");
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("You're signed out.")).toBeVisible();

  // The link worked once; opening it again asks for a new one.
  await page.goto(link);
  await expect(page.getByText("This sign-in link was already used or has expired.", { exact: false })).toBeVisible();
});
