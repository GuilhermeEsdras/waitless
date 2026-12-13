import { expect, test } from "@playwright/test";

test("SEO routes, structured data, use-case pages, and private noindex rules work cleanly", async ({
  page,
  request,
}) => {
  // 1. robots.txt allows public routes, disallows private routes, and points to sitemap.xml.
  const robots = await request.get("/waitless/robots.txt");
  expect(robots.status()).toBe(200);
  const robotsText = await robots.text();
  expect(robotsText).toContain("/waitless/sitemap.xml");
  expect(robotsText).toContain("/waitless/status");
  expect(robotsText).toContain("/waitless/admin");
  expect(robotsText).toContain("/waitless/t/");

  // 2. sitemap.xml indexes home, use-case pages, /new, /docs, and /status.
  const sitemap = await request.get("/waitless/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const sitemapXml = await sitemap.text();
  for (const suffix of [
    "/waitless",
    "/waitless/for",
    "/waitless/for/barbershops",
    "/waitless/for/clinics",
    "/waitless/for/food-trucks",
    "/waitless/for/events",
    "/waitless/new",
    "/waitless/docs",
    "/waitless/status",
  ]) {
    expect(sitemapXml).toContain(suffix);
  }

  // 3. Landing page exposes canonical link and SoftwareApplication + FAQPage JSON-LD.
  await page.goto("/waitless");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/waitless$/);
  const homeJsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(homeJsonLd).toContain("SoftwareApplication");
  expect(homeJsonLd).toContain("FAQPage");

  // 4. Use-case hub links to all four venues and opens Barbershops cleanly.
  await page.goto("/waitless/for");
  await expect(page.getByRole("heading", { name: "Built for lines in the real world." })).toBeVisible();
  await page
    .getByRole("link", { name: /Read guide/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/waitless\/for\/barbershops$/);
  await expect(page.getByRole("heading", { name: "Full chairs, zero crowded waiting benches." })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/waitless\/for\/barbershops$/);
  const venueJsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(venueJsonLd).toContain("BreadcrumbList");
  expect(venueJsonLd).toContain("FAQPage");

  // 5. Unknown use case returns 404.
  const unknown = await page.goto("/waitless/for/unknown-place");
  expect(unknown?.status()).toBe(404);

  // 6. Private routes send noindex, nofollow.
  await page.goto("/waitless/admin");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});
