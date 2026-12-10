import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./mail";

test("regular users are blocked from /admin while configured superadmin sees live platform overview", async ({
  page,
  request,
}) => {
  // Anonymous visitor visits the landing page so a real page visit beacon is recorded.
  await page.goto("/waitless");
  await expect(page.getByRole("heading", { name: "Leave the line. Keep your place." })).toBeVisible();

  // Regular account cannot see the admin shortcut or access /admin.
  await signIn(page, request, uniqueEmail("user"));
  await expect(page.getByRole("link", { name: "Admin", exact: true })).toHaveCount(0);
  await page.goto("admin");
  await expect(page.getByRole("heading", { name: "Superadmin only" })).toBeVisible();

  // Sign out before signing in as superadmin.
  await page.goto("account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("You're signed out.")).toBeVisible();

  // Superadmin signs in and accesses global platform metrics.
  await signIn(page, request, "guilherme.esdras.dev@gmail.com");
  await expect(page.getByRole("link", { name: "Admin", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Admin", exact: true }).click();
  await expect(page).toHaveURL(/\/waitless\/admin$/);
  await expect(page.getByRole("heading", { name: "Platform overview" })).toBeVisible();
  const kpis = page.getByRole("region", { name: "Key platform metrics" });
  await expect(kpis.getByText("Unique visitors", { exact: true })).toBeVisible();
  await expect(kpis.getByText("Page views", { exact: true })).toBeVisible();
  await expect(kpis.getByText("Accounts created", { exact: true })).toBeVisible();

  // Switch chart tab & period filter cleanly.
  await page.getByRole("button", { name: "30d" }).click();
  await expect(page.getByRole("heading", { name: "Daily activity (last 30 days)" })).toBeVisible();
  await page.getByRole("button", { name: "Tickets" }).click();
  await expect(page.getByText("Tickets served", { exact: true })).toBeVisible();
});
