import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./mail";

test("regular users are blocked from /admin while superadmin has full governance control", async ({
  page,
  request,
}) => {
  // Anonymous visitor visits the landing page so a real page visit beacon is recorded.
  await page.goto("/waitless");
  await expect(page.getByRole("heading", { name: "Leave the line. Keep your place." })).toBeVisible();

  // Regular account cannot see the admin shortcut or access /admin.
  const regularEmail = uniqueEmail("user");
  await signIn(page, request, regularEmail);
  await expect(page.getByRole("link", { name: "Admin", exact: true })).toHaveCount(0);
  await page.goto("admin");
  await expect(page.getByRole("heading", { name: "Superadmin only" })).toBeVisible();

  // Create a quick anonymous queue so superadmin can inspect, control, and delete it.
  await page.goto("new");
  await page.getByLabel("Queue name").fill("E2E Moderated Line");
  await page.getByLabel("Ticket letter").fill("M");
  await page.getByRole("button", { name: "Create queue" }).click();
  await expect(page.getByRole("heading", { name: "Your queue is ready" })).toBeVisible();

  // Sign out before signing in as superadmin.
  await page.goto("account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("You're signed out.")).toBeVisible();

  // Superadmin signs in and accesses Overview + Demo control + Queues + Accounts + Audit.
  await signIn(page, request, "guilherme.esdras.dev@gmail.com");
  await expect(page.getByRole("link", { name: "Admin", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Admin", exact: true }).click();
  await expect(page).toHaveURL(/\/waitless\/admin$/);
  await expect(page.getByRole("heading", { name: "Platform overview" })).toBeVisible();
  const kpis = page.getByRole("region", { name: "Key platform metrics" });
  await expect(kpis.getByText("Unique visitors", { exact: true })).toBeVisible();
  await expect(kpis.getByText("Page views", { exact: true })).toBeVisible();
  await expect(kpis.getByText("Accounts created", { exact: true })).toBeVisible();

  // Dedicated demo control card is present and works.
  await expect(page.getByRole("heading", { name: "Public demonstration line" })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Reset DEMO42 now" }).click();
  await expect(page.getByText("DEMO42 reset with fresh tickets.")).toBeVisible();

  // Queues tab lists the quick queue and lets superadmin delete it permanently.
  await page.getByRole("button", { name: "Queues", exact: true }).click();
  const row = page.getByRole("listitem").filter({ has: page.getByText("E2E Moderated Line") }).first();
  await expect(row).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await row.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText(/deleted permanently/)).toBeVisible();

  // Accounts & Audit tabs render live entries cleanly.
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await expect(page.getByText(regularEmail)).toBeVisible();

  await page.getByRole("button", { name: "Audit log", exact: true }).click();
  await expect(page.getByText("ADMIN_QUEUE_DELETED").first()).toBeVisible();
});
