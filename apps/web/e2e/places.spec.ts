import { devices, expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./mail";

// A real business from zero: sign in, set up the place in two fields, and run the line from the
// dashboard with the session alone. No staff key anywhere.

const apiUrl = process.env.E2E_API_URL ?? "http://localhost:8080";

test("an owner sets up a place and runs its first queue in under two minutes", async ({ page, request, browser }) => {
  const started = Date.now();
  await signIn(page, request, uniqueEmail("owner"));

  await expect(page.getByRole("heading", { name: "Set up your place" })).toBeVisible();
  await page.getByLabel("Business name").fill("E2E Barbershop");
  await page.getByLabel("First queue").fill("Haircut");
  await page.getByRole("button", { name: "Open my place" }).click();

  await expect(page.getByRole("heading", { name: "E2E Barbershop" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Haircut" })).toBeVisible();
  await page.getByLabel("Add a queue").fill("Beard");
  await page.getByRole("button", { name: "Add", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Beard" })).toBeVisible();

  // A customer joins the first queue from its code.
  const haircut = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Haircut" }) });
  const code = (await haircut.locator(".font-mono").textContent())!.trim();
  const phone = await (await browser.newContext({ ...devices["Pixel 7"], locale: "en-US" })).newPage();
  await phone.goto(`join/${code}`);
  await phone.getByRole("button", { name: "Take a ticket" }).click();
  await expect(phone.getByText("A001")).toBeVisible();

  // The owner calls them from the console, signed in, with no staff link.
  await haircut.getByRole("link", { name: "Open console" }).click();
  await page.getByRole("button", { name: "Call next · A001" }).click();
  await expect(phone.getByText("You're up")).toBeVisible();
  expect(Date.now() - started).toBeLessThan(120_000);
});

test("a queue made before signing in is one tap away from the business", async ({ page, request }) => {
  // Made at /new on this device: its staff key stays in local storage.
  await page.goto("new");
  await page.getByLabel("Queue name").fill("E2E food truck");
  await page.getByLabel("Ticket letter").fill("F");
  await page.getByRole("button", { name: "Create queue" }).click();
  await expect(page.getByRole("heading", { name: "Your queue is ready" })).toBeVisible();
  const code = (await page.locator("main .font-mono").first().textContent())!.trim();

  await signIn(page, request, uniqueEmail("trucker"));
  await page.getByLabel("Business name").fill("E2E Tacos");
  await page.getByRole("button", { name: "Open my place" }).click();

  await expect(page.getByRole("heading", { name: "Queues on this device" })).toBeVisible();
  await page.getByRole("button", { name: "Add to E2E Tacos" }).click();
  await expect(page.getByText("E2E food truck is now part of E2E Tacos.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "E2E food truck" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Queues on this device" })).toBeHidden();

  // Tickets keep their letter; the queue now answers to the owner's session too.
  const board = await request.get(`${apiUrl}/api/queues/${code}/board`);
  expect((await board.json()).name).toBe("E2E food truck");
});

test("signed-in users see tailored home screens before and after setting up a business", async ({ page, request }) => {
  const email = uniqueEmail("home");
  await signIn(page, request, email);

  // Signed in without a business: visiting /waitless shows the welcome hub, not the marketing landing page.
  await page.goto("/waitless");
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your account is ready." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Leave the line. Keep your place." })).toHaveCount(0);

  await page.getByRole("link", { name: /Set up your place/ }).click();
  await page.getByLabel("Business name").fill("E2E Cafe");
  await page.getByLabel("First queue").fill("Coffee");
  await page.getByRole("button", { name: "Open my place" }).click();
  await expect(page.getByRole("heading", { name: "E2E Cafe" })).toBeVisible();

  // Signed in with a business: visiting /waitless shows the command center with metrics and queues.
  await page.goto("/waitless");
  await expect(page.getByRole("heading", { name: "E2E Cafe" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coffee" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Open console/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Leave the line. Keep your place." })).toHaveCount(0);
});
