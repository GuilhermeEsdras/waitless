import { devices, expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./mail";
import { choose } from "./ui";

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
  await page.getByRole("button", { name: "Add a queue" }).click();
  await page.getByLabel("Queue name").fill("Beard");
  await page.getByRole("button", { name: "Add", exact: true }).click();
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

test("the dashboard follows the line by itself and manages desks, pauses and history", async ({ page, request }) => {
  await signIn(page, request, uniqueEmail("manager"));
  await page.getByLabel("Business name").fill("E2E Clinic");
  await page.getByLabel("First queue").fill("Triage");
  await page.getByRole("button", { name: "Open my place" }).click();
  const queue = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Triage" }) });
  const code = (await queue.locator(".font-mono").textContent())!.trim();

  // Three rooms in one go, and one more carries on from the last number.
  await queue.getByRole("button", { name: "Set up" }).click();
  const deskForm = page.getByRole("dialog", { name: "Queue settings" }).locator("[data-desks]");
  await deskForm.getByLabel("Name").fill("Room");
  await choose(page, deskForm.getByRole("combobox", { name: "How many" }), "3");
  await expect(deskForm.getByText("Creates Room 1 to Room 3.")).toBeVisible();
  await deskForm.getByRole("button", { name: "Add 3" }).click();
  await expect(deskForm.getByText("Room 3", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  const desks = queue.getByRole("list", { name: "Who is at each desk" });
  await expect(desks.getByRole("listitem")).toHaveCount(3);
  await expect(desks.getByText("Free")).toHaveCount(3);

  // Two people join from somewhere else; the numbers change here with nobody touching the page.
  for (const firstName of ["Ana", "Bruno"]) {
    const joined = await request.post(`${apiUrl}/api/queues/${code}/tickets`, {
      headers: { "Idempotency-Key": `e2e-${code}-${firstName}` },
      data: { firstName },
    });
    expect(joined.ok()).toBe(true);
  }
  await expect(queue.getByText("2 waiting")).toBeVisible({ timeout: 15_000 });

  // Pause and open without leaving the dashboard.
  await queue.getByRole("button", { name: "Pause" }).click();
  await expect(queue.getByText("Paused", { exact: true })).toBeVisible();
  await queue.getByRole("button", { name: "Open queue" }).click();
  await expect(queue.getByText("Open", { exact: true })).toBeVisible();

  // Serve Ana from the console, then find her in the history and filter her out.
  await queue.getByRole("link", { name: "Open console" }).click();
  await page.getByRole("button", { name: "Call next · A001" }).click();
  await page.getByRole("button", { name: "Served", exact: true }).click();
  await page.goto("app");
  const history = page.getByRole("region", { name: "Recent services" });
  await expect(history.getByText("Ana")).toBeVisible();
  await choose(page, history.getByRole("combobox", { name: "Filter by outcome" }), "Missed");
  await expect(history.getByText("Nothing matches this filter yet.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Last 7 days" }).getByText("1 served, 0 missed.")).toBeVisible();
});

test("a wrong address offers the queue code instead of a dead end", async ({ page }) => {
  const response = await page.goto("nowhere");
  expect(response?.status()).toBe(404);
  await page.getByLabel("Have a queue code?").fill("demo42");
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(page).toHaveURL(/\/waitless\/join\/DEMO42$/);
});
