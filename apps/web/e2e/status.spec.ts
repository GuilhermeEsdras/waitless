import { expect, test } from "@playwright/test";

test("Go route handlers serve live JSON status, dynamic SVG badges, and the /status page", async ({
  page,
  request,
}) => {
  const statusRes = await request.get("/waitless/api/status");
  expect(statusRes.status()).toBe(200);
  const statusJson = await statusRes.json();
  expect(statusJson.runtime).toBe("go");
  expect(statusJson.status).toBe("operational");
  expect(statusJson.api?.status).toBe("UP");
  expect(statusJson.liveness?.status).toBe("UP");
  expect(statusJson.demo?.code).toBe("DEMO42");

  const statusBadge = await request.get("/waitless/api/badge/status");
  expect(statusBadge.status()).toBe(200);
  expect(statusBadge.headers()["content-type"]).toContain("image/svg+xml");
  const statusSvg = await statusBadge.text();
  expect(statusSvg).toContain("<svg");
  expect(statusSvg).toContain("Waitless API");

  const demoBadge = await request.get("/waitless/api/badge/DEMO42");
  expect(demoBadge.status()).toBe(200);
  expect(demoBadge.headers()["content-type"]).toContain("image/svg+xml");
  const demoSvg = await demoBadge.text();
  expect(demoSvg).toContain("<svg");
  expect(demoSvg).toContain("DEMO42");

  const coverDarkEn = await request.get("/waitless/api/cover?theme=dark&lang=en");
  expect(coverDarkEn.status()).toBe(200);
  expect(coverDarkEn.headers()["content-type"]).toContain("image/svg+xml");
  const coverDarkText = await coverDarkEn.text();
  expect(coverDarkText).toContain("<svg");
  expect(coverDarkText).toContain("Leave the line.");
  expect(coverDarkText).toContain("DEMO42");

  const coverLightPt = await request.get("/waitless/api/cover?theme=light&lang=pt-BR");
  expect(coverLightPt.status()).toBe(200);
  expect(coverLightPt.headers()["content-type"]).toContain("image/svg+xml");
  const coverLightText = await coverLightPt.text();
  expect(coverLightText).toContain("<svg");
  expect(coverLightText).toContain("Saia da fila.");
  expect(coverLightText).toContain("Sem perder a vez.");

  await page.goto("/waitless/status");
  await expect(page.getByRole("heading", { name: "System status" })).toBeVisible();
  await expect(page.getByText("All systems operational")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Waitless API" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Liveness probe" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Live SVG badges" })).toBeVisible();
});
