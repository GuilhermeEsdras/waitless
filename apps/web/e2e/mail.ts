import { type APIRequestContext, expect, type Page } from "@playwright/test";

// Emails go over real SMTP to Mailpit (infra/compose.yaml); tests follow links from that inbox
// like a person would.
const mailpitUrl = process.env.E2E_MAILPIT_URL ?? "http://localhost:8025";

/** The first link in the newest email to this address whose text contains `marker`. */
export async function linkFromEmail(request: APIRequestContext, email: string, marker = "#token="): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(async () => {
      const search = await request.get(`${mailpitUrl}/api/v1/search`, { params: { query: `to:"${email}"` } });
      const { messages } = (await search.json()) as { messages: { ID: string }[] };
      for (const { ID } of messages) {
        const message = await request.get(`${mailpitUrl}/api/v1/message/${ID}`);
        const { Text } = (await message.json()) as { Text: string };
        link = Text.match(/https?:\/\/\S+/g)?.find((url) => url.includes(marker));
        if (link) return link;
      }
      return undefined;
    })
    .toBeTruthy();
  return link!;
}

export const uniqueEmail = (name: string) =>
  `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`;

/** Signs in on this page with an email link, and lands on the places dashboard. */
export async function signIn(page: Page, request: APIRequestContext, email: string) {
  await page.goto("signin");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto(await linkFromEmail(request, email, "/signin/verify#token="));
  await expect(page).toHaveURL(/\/waitless\/app$/);
}
