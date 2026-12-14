import { expect, test } from "@playwright/test";
import { choose } from "./ui";

// The poster prints as one sheet, in the queue's language, with the controls left off the paper.

const apiUrl = process.env.E2E_API_URL ?? "http://localhost:8080";

test("a queue's poster prints on one page in the chosen language", async ({ page, request }) => {
  const created = await request.post(`${apiUrl}/api/queues`, { data: { name: "E2E food bank", prefix: "F" } });
  const { code } = (await created.json()) as { code: string };

  await page.goto(`poster/${code}`);
  await expect(page.getByRole("heading", { name: "Print the poster" })).toBeVisible();
  const sheet = page.locator("article");
  await expect(sheet.getByRole("heading", { name: "Leave the line. Keep your place." })).toBeVisible();
  await expect(sheet.getByText("E2E food bank", { exact: true })).toBeVisible();
  await expect(sheet.getByRole("img", { name: "QR code to join E2E food bank" })).toBeVisible();
  await expect(sheet.getByText(code)).toBeVisible();

  await choose(page, page.getByRole("combobox", { name: "Poster language" }), "Português");
  await expect(sheet.getByRole("heading", { name: "Saia da fila. Sem perder a vez." })).toBeVisible();
  await expect(sheet).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { name: "Print the poster" })).toBeVisible();

  await choose(page, page.getByRole("combobox", { name: "Paper" }), "Letter");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "Print the poster" })).toBeHidden();
  const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  // Letter is 612 x 792 points.
  expect(pdf).toMatch(/\/MediaBox\s*\[\s*0 0 612 792\s*\]/);
});
