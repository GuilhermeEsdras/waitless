// Photographs the design system's cover in each language. Needs `pnpm design-system` running.
import { chromium } from "@playwright/test";
import { resolve } from "node:path";

const STORYBOOK = process.env.STORYBOOK_URL ?? "http://localhost:6006";
const size = { width: 1280, height: 640 };

const browser = await chromium.launch();
for (const locale of ["en", "pt-BR"]) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const globals = `theme:dark;locale:${locale}`;
  await page.goto(`${STORYBOOK}/iframe.html?id=welcome--cover-image&viewMode=story&globals=${globals}`);
  await page.locator(".ds-cover").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const path = resolve(import.meta.dirname, `../.storybook/static/cover.${locale}.png`);
  await page.locator(".ds-cover").screenshot({ path, animations: "disabled" });
  console.log(path);
}
await browser.close();
