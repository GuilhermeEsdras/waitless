import { type Browser, devices, expect, type Page, test } from "@playwright/test";
import { confirmWith } from "./ui";

// One line, four devices at once: the staff console on a laptop, the board on a TV and two
// customers on phones. Nobody reloads a page: every change has to arrive over Server-Sent Events.

const apiUrl = process.env.E2E_API_URL ?? "http://localhost:8080";

type DeviceOptions = Parameters<Browser["newContext"]>[0] & { defaultBrowserType?: string };

async function device(browser: Browser, { defaultBrowserType: _, ...options }: DeviceOptions): Promise<Page> {
  const context = await browser.newContext({ ...options, locale: "en-US" });
  return context.newPage();
}

test("staff, TV and phones stay in sync while the line moves", async ({ browser, request, baseURL }) => {
  const created = await request.post(`${apiUrl}/api/queues`, { data: { name: "E2E barbershop", prefix: "A" } });
  expect(created.ok()).toBeTruthy();
  const { code, staffKey } = (await created.json()) as { code: string; staffKey: string };

  const staff = await device(browser, { baseURL, viewport: { width: 1280, height: 800 } });
  const tv = await device(browser, { baseURL, viewport: { width: 1920, height: 1080 } });
  const ana = await device(browser, { baseURL, ...devices["Pixel 7"] });
  const bruno = await device(browser, { baseURL, ...devices["iPhone 15"] });

  await staff.goto(`console/${code}#key=${staffKey}`);
  await expect(staff.getByText("The line is empty.")).toBeVisible();
  await tv.goto(`display/${code}`);
  await expect(tv.getByText("Nobody waiting")).toBeVisible();

  // Two customers scan the QR code and take tickets.
  for (const phone of [ana, bruno]) {
    await phone.goto(`join/${code}`);
    await phone.getByRole("button", { name: "Take a ticket" }).click();
    await expect(phone).toHaveURL(/\/waitless\/t\//);
  }
  await expect(ana.getByText("A001")).toBeVisible();
  await expect(bruno.getByText("A002")).toBeVisible();

  // The console and the TV see both, live.
  await expect(staff.getByRole("button", { name: "Call next · A001" })).toBeVisible();
  await expect(tv.getByText("A002")).toBeVisible();

  // Staff call the next ticket from desk "Chair 2".
  await staff.getByLabel("Desk").fill("Chair 2");
  await staff.getByRole("button", { name: "Call next · A001" }).click();

  await expect(ana.getByText("You're up")).toBeVisible();
  await expect(ana.getByText("Head to Chair 2.")).toBeVisible();
  await expect(bruno.getByText("You're next")).toBeVisible();
  await expect(tv.locator(".ticket-number")).toHaveText("A001");
  await expect(staff.getByRole("button", { name: "Call next · A002" })).toBeVisible();

  // Served, then the second customer gives up their place.
  await staff.getByRole("button", { name: "Served", exact: true }).click();
  await expect(ana.getByText("Served. Thanks for waiting less.")).toBeVisible();

  await bruno.getByRole("button", { name: "Leave the line" }).click();
  await bruno.getByRole("dialog", { name: "Leave the line?" }).getByRole("button", { name: "Leave the line" }).click();
  await expect(bruno.getByText("You left the line.")).toBeVisible();
  await expect(staff.getByText("The line is empty.")).toBeVisible();
  await expect(tv.getByText("Nobody waiting")).toBeVisible();
});

test("two desks work the same line, and either can finish the other's ticket", async ({
  browser,
  request,
  baseURL,
}) => {
  const created = await request.post(`${apiUrl}/api/queues`, { data: { name: "E2E two desks", prefix: "T" } });
  const { code, staffKey } = (await created.json()) as { code: string; staffKey: string };
  for (const firstName of ["Ana", "Bruno", "Carla"]) {
    const joined = await request.post(`${apiUrl}/api/queues/${code}/tickets`, {
      headers: { "Idempotency-Key": `e2e-desks-${code}-${firstName}` },
      data: { firstName },
    });
    expect(joined.ok()).toBe(true);
  }

  const one = await device(browser, { baseURL, viewport: { width: 1280, height: 800 } });
  const two = await device(browser, { baseURL, ...devices["Pixel 7"] });
  for (const [staff, desk, next] of [
    [one, "Desk 1", "T001"],
    [two, "Desk 2", "T002"],
  ] as const) {
    await staff.goto(`console/${code}#key=${staffKey}`);
    await staff.getByRole("textbox", { name: "Desk" }).fill(desk);
    await staff.getByRole("button", { name: `Call next · ${next}` }).click();
    await expect(staff.getByRole("region", { name: `Now serving · ${desk}` }).getByText(next)).toBeVisible();
  }

  // Desk 1 keeps its own customer on the stage and sees the other one in the list.
  await expect(one.getByRole("region", { name: "Now serving · Desk 1" }).getByText("T001")).toBeVisible();
  const others = one.getByRole("region", { name: "At the desks" });
  await expect(others.getByText("T002")).toBeVisible();
  await others.getByRole("button", { name: "Served: T002" }).click();
  await expect(others).toBeHidden();
  await expect(two.getByRole("region", { name: "Now serving" }).getByText("T002")).toBeHidden();

  // Taking someone off the line asks first, and keeping them changes nothing.
  await one.getByRole("button", { name: "Remove T003" }).click();
  await one.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  await expect(one.getByText("Carla")).toBeVisible();
  await one.getByRole("button", { name: "Remove T003" }).click();
  await confirmWith(one, "Remove");
  await expect(one.getByText("The line is empty.")).toBeVisible();
});

test("a retried ticket request never creates a second ticket", async ({ request }) => {
  const created = await request.post(`${apiUrl}/api/queues`, { data: { name: "E2E retries", prefix: "R" } });
  const { code } = (await created.json()) as { code: string };
  const headers = { "Idempotency-Key": `e2e-retry-${Date.now()}` };

  const first = await request.post(`${apiUrl}/api/queues/${code}/tickets`, { headers, data: {} });
  const again = await request.post(`${apiUrl}/api/queues/${code}/tickets`, { headers, data: {} });

  expect((await first.json()).number).toBe("R001");
  expect((await again.json()).number).toBe("R001");
});

test("a crowded room waits for its ticket instead of seeing an error", async ({ page, request }) => {
  const created = await request.post(`${apiUrl}/api/queues`, { data: { name: "E2E crowd", prefix: "C" } });
  const { code } = (await created.json()) as { code: string };
  const keys: (string | undefined)[] = [];
  await page.route(`**/api/queues/${code}/tickets`, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    keys.push(route.request().headers()["idempotency-key"]);
    if (keys.length > 1) return route.continue();
    await route.fulfill({
      status: 429,
      headers: { "access-control-allow-origin": "*" },
      contentType: "application/problem+json",
      body: JSON.stringify({ status: 429, code: "RATE_LIMITED" }),
    });
  });

  await page.goto(`join/${code}`);
  await page.getByRole("button", { name: "Take a ticket" }).click();

  await expect(page.getByText("Lots of people are joining right now.")).toBeVisible();
  await expect(page).toHaveURL(/\/t\//, { timeout: 15_000 });
  await expect(page.getByText("C001").first()).toBeVisible();
  expect(new Set(keys).size).toBe(1);
});

test("a customer who returns to the home page sees their active ticket and can jump back in", async ({
  browser,
  request,
  baseURL,
}) => {
  const created = await request.post(`${apiUrl}/api/queues`, { data: { name: "E2E return", prefix: "A" } });
  expect(created.ok()).toBeTruthy();
  const { code, staffKey } = (await created.json()) as { code: string; staffKey: string };

  const phone = await device(browser, { baseURL, ...devices["Pixel 7"] });
  await phone.goto(`join/${code}`);
  await phone.getByRole("button", { name: "Take a ticket" }).click();
  await expect(phone).toHaveURL(/\/waitless\/t\//);
  const ticketUrl = phone.url();
  await expect(phone.getByRole("button", { name: "Copy ticket link" })).toBeVisible();

  // Reopen at the landing page: CustomerHome replaces the marketing page and shows the active ticket.
  await phone.goto("/waitless");
  const homeRegion = phone.getByRole("region", { name: "Your active ticket" });
  await expect(homeRegion).toBeVisible();
  await expect(homeRegion.getByText("A001")).toBeVisible();
  await expect(phone.getByRole("heading", { name: "Your place in E2E return" })).toBeVisible();
  await expect(phone.getByRole("heading", { name: "Leave the line. Keep your place." })).toHaveCount(0);
  await expect(phone.getByRole("link", { name: "Return to ticket A001 for E2E return" })).toBeVisible();

  // Other site pages still render the floating return dock.
  await phone.goto("docs");
  await expect(phone.getByRole("region", { name: "Your active ticket" })).toBeVisible();

  await phone
    .getByRole("region", { name: "Your active ticket" })
    .getByRole("link", { name: /Return to ticket/ })
    .click();
  await expect(phone).toHaveURL(ticketUrl);

  // Once the ticket ends, returning home restores the marketing landing page and cleans up the old ticket.
  const callRes = await request.post(`${apiUrl}/api/queues/${code}/call-next`, {
    headers: { "X-Staff-Key": staffKey, "Idempotency-Key": `e2e-call-${Date.now()}` },
    data: {},
  });
  expect(callRes.ok()).toBeTruthy();
  const serveRes = await request.post(`${apiUrl}/api/queues/${code}/tickets/A001/serve`, {
    headers: { "X-Staff-Key": staffKey },
  });
  expect(serveRes.ok()).toBeTruthy();

  await phone.goto("/waitless");
  await expect(phone.getByRole("heading", { name: "Leave the line. Keep your place." })).toBeVisible();
  await expect(phone.getByRole("region", { name: "Your active ticket" })).toHaveCount(0);
  await expect(phone.getByRole("link", { name: "Return to ticket A001 for E2E return" })).toHaveCount(0);
});

test("Portuguese console actions fit narrow screens", async ({ browser, request, baseURL }) => {
  const created = await request.post(`${apiUrl}/api/queues`, { data: { name: "E2E mobile", prefix: "M" } });
  expect(created.ok()).toBe(true);
  const { code, staffKey } = await created.json();
  const page = await browser.newPage({ baseURL, locale: "pt-BR", viewport: { width: 320, height: 720 } });
  await page.goto(`console/${code}#key=${staffKey}`);
  const stage = page.getByRole("region", { name: "Atendendo" });
  await expect(stage.getByRole("button", { name: "Chamar de novo" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 720 });
    const overflow = await stage
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons
          .filter(
            (button) =>
              button.scrollWidth > button.clientWidth || button.getBoundingClientRect().right > window.innerWidth,
          )
          .map((button) => button.textContent),
      );
    expect(overflow, `Buttons at ${width}px`).toEqual([]);
  }
  await page.close();
});
