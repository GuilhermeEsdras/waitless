import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./mail";
import { choose, confirmWith } from "./ui";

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

  // Create a real business so superadmin can inspect and manage locations, queues, and delete it.
  await page.goto("app");
  await page.getByLabel("Business name").fill("E2E Barber Co");
  await page.getByLabel("First queue").fill("Main Line");
  await page.getByRole("button", { name: "Open my place" }).click();
  await expect(page.getByRole("heading", { name: "E2E Barber Co" })).toBeVisible();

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

  // Superadmin signs in and accesses Overview + Demo control + Queues + Businesses + Accounts + Audit.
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
  await page.getByRole("button", { name: "Reset DEMO42 now" }).click();
  await confirmWith(page, "Reset DEMO42 now");
  await expect(page.getByText("DEMO42 reset with fresh tickets.")).toBeVisible();

  // Manage business directly from Overview's Recent businesses card -> Businesses detail panel.
  const recentOrgRow = page
    .getByRole("listitem")
    .filter({ has: page.getByText("E2E Barber Co") })
    .first();
  await expect(recentOrgRow).toBeVisible();
  await recentOrgRow.getByRole("button", { name: "Manage", exact: true }).click();

  const orgCard = page
    .getByRole("listitem")
    .filter({ has: page.getByText("E2E Barber Co") })
    .first();
  await expect(orgCard.getByRole("region", { name: "Locations" })).toBeVisible();

  // Rename business
  await orgCard.getByRole("button", { name: "Rename", exact: true }).click();
  await orgCard.locator("form input").first().fill("E2E Barber Studio");
  await orgCard.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Business name updated.")).toBeVisible();

  const renamedCard = page
    .getByRole("listitem")
    .filter({ has: page.getByText("E2E Barber Studio") })
    .first();

  // Add location "Downtown", create queue "VIP Cut" inside it, then clean up queue, location, and org.
  await renamedCard.getByRole("button", { name: "+ Add location" }).click();
  await renamedCard.getByPlaceholder("Location name (e.g. Downtown)").fill("Downtown");
  await renamedCard.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Location created.")).toBeVisible();
  await expect(renamedCard.getByText("Downtown", { exact: true })).toBeVisible();

  await renamedCard.getByRole("button", { name: "+ Create queue" }).click();
  await choose(page, renamedCard.getByRole("combobox").first(), "Downtown");
  await renamedCard.getByPlaceholder("Queue name (e.g. Haircut)").fill("VIP Cut");
  await renamedCard.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Queue created.")).toBeVisible();

  const vipQueueRow = renamedCard
    .getByRole("listitem")
    .filter({ has: page.getByText("VIP Cut") })
    .first();
  await expect(vipQueueRow).toBeVisible();
  await vipQueueRow.getByRole("button", { name: "Delete", exact: true }).click();
  await confirmWith(page, "Delete");
  await expect(page.getByText(/^Queue .* deleted permanently/).first()).toBeVisible();

  const downtownRow = renamedCard
    .getByRole("listitem")
    .filter({ has: page.getByText("Downtown") })
    .first();
  await downtownRow.getByRole("button", { name: "Delete", exact: true }).click();
  await confirmWith(page, "Delete");
  await expect(page.getByText("Location Downtown deleted.")).toBeVisible();

  await renamedCard.getByRole("button", { name: "Delete", exact: true }).first().click();
  await confirmWith(page, "Delete");
  await expect(page.getByText("Business E2E Barber Studio deleted permanently.")).toBeVisible();

  // Queues tab lists the quick queue and lets superadmin delete it permanently.
  await page.getByRole("tab", { name: "Queues", exact: true }).click();
  const row = page
    .getByRole("listitem")
    .filter({ has: page.getByText("E2E Moderated Line") })
    .first();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Delete" }).click();
  await confirmWith(page, "Delete");
  await expect(page.getByText(/^Queue .* deleted permanently/).first()).toBeVisible();

  // Accounts & Audit tabs render live entries cleanly.
  await page.getByRole("tab", { name: "Accounts", exact: true }).click();
  await expect(page.getByText(regularEmail)).toBeVisible();

  await page.getByRole("tab", { name: "Audit log", exact: true }).click();
  await expect(page.getByText("ADMIN_LOCATION_CREATED").first()).toBeVisible();
  await expect(page.getByText("ADMIN_ORG_DELETED").first()).toBeVisible();
  await expect(page.getByText("ADMIN_QUEUE_DELETED").first()).toBeVisible();
});
