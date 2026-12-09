// Captures real screens of the app for the landing page (public/screens): a phone showing
// "your turn", the TV board and the staff console, in both languages and both themes.
// Needs the API and the web running locally: `pnpm dev` here and the API on :8080.
//   pnpm capture:screens
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const API = process.env.API_URL ?? "http://localhost:8080/api";
const WEB = process.env.WEB_URL ?? "http://localhost:3000/waitless";
const out = resolve(dirname(fileURLToPath(import.meta.url)), "../public/screens");
mkdirSync(out, { recursive: true });

async function post(path, body, headers = {}) {
  const response = await fetch(API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body ?? {}),
  });
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
  const text = await response.text();
  return text ? JSON.parse(text) : undefined;
}

// One line, mid-service: three people called at chair 2, the third one is the phone's owner.
async function seed(name, desk) {
  const queue = await post("/queues", { name, prefix: "A" });
  const tickets = [];
  for (const firstName of ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Fábio"]) {
    tickets.push(await post(`/queues/${queue.code}/tickets`, { firstName }, { "Idempotency-Key": crypto.randomUUID() }));
  }
  const staff = { "X-Staff-Key": queue.staffKey };
  for (let i = 0; i < 3; i++) {
    await post(`/queues/${queue.code}/call-next`, { desk }, { ...staff, "Idempotency-Key": crypto.randomUUID() });
  }
  for (const number of [tickets[0].number, tickets[1].number]) {
    await post(`/queues/${queue.code}/tickets/${number}/serve`, {}, staff);
  }
  return { queue, mine: tickets[2] };
}

async function encode(png, name, width) {
  const image = sharp(png).resize({ width, withoutEnlargement: true });
  await image.clone().avif({ quality: 52, effort: 6 }).toFile(`${out}/${name}.avif`);
  await image.clone().webp({ quality: 78 }).toFile(`${out}/${name}.webp`);
  console.log(`screens/${name}`);
}

const browser = await chromium.launch();
for (const locale of ["en", "pt-BR"]) {
  const en = locale === "en";
  const desk = en ? "Chair 2" : "Cadeira 2";
  const { queue, mine } = await seed(en ? "Corner Barbershop" : "Barbearia da Esquina", desk);
  for (const theme of ["light", "dark"]) {
    const shot = async (path, viewport, scale, name, width) => {
      const context = await browser.newContext({ viewport, deviceScaleFactor: scale, reducedMotion: "reduce", locale });
      await context.addCookies([{ name: "WAITLESS_LOCALE", value: locale, url: WEB }]);
      await context.addInitScript(
        ([staffKey, code, t, d]) => {
          localStorage.setItem("waitless-theme", t);
          localStorage.setItem(`waitless:staff:${code}`, staffKey);
          localStorage.setItem("waitless:desk", d);
        },
        [queue.staffKey, queue.code, theme, desk],
      );
      const page = await context.newPage();
      await page.goto(WEB + path, { waitUntil: "networkidle" });
      // The dev server's floating indicator is not part of the product.
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      await page.waitForTimeout(1500);
      await encode(await page.screenshot(), name, width);
      await context.close();
    };
    await shot(`/t/${mine.token}`, { width: 390, height: 844 }, 2, `phone.${locale}.${theme}`, 780);
    await shot(`/console/${queue.code}#key=${queue.staffKey}`, { width: 880, height: 640 }, 2, `console.${locale}.${theme}`, 1400);
    // The TV board is dark in both themes.
    if (theme === "dark") await shot(`/display/${queue.code}`, { width: 1920, height: 1080 }, 1, `tv.${locale}`, 1600);
  }
}
await browser.close();
