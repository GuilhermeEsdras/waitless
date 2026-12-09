import { expect, type APIRequestContext, test } from "@playwright/test";

// Sign-in by email link, end to end: the API sends a real email over SMTP to Mailpit
// (infra/compose.yaml), and the test follows the link from that inbox like a person would.

const mailpitUrl = process.env.E2E_MAILPIT_URL ?? "http://localhost:8025";

async function signInLink(request: APIRequestContext, email: string): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(async () => {
      const search = await request.get(`${mailpitUrl}/api/v1/search`, { params: { query: `to:"${email}"` } });
      const { messages } = (await search.json()) as { messages: { ID: string }[] };
      if (!messages.length) return undefined;
      const message = await request.get(`${mailpitUrl}/api/v1/message/${messages[0].ID}`);
      const { Text } = (await message.json()) as { Text: string };
      link = Text.match(/https?:\/\/\S+#token=\S+/)?.[0];
      return link;
    })
    .toBeTruthy();
  return link!;
}

test("an owner signs in with the link from their email and signs out", async ({ page, request }) => {
  const email = `owner-${Date.now()}@example.com`;

  await page.goto("signin");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();

  const link = await signInLink(request, email);
  await page.goto(link);

  await expect(page).toHaveURL(/\/waitless\/account$/);
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("You're signed out.")).toBeVisible();

  // The link worked once; opening it again asks for a new one.
  await page.goto(link);
  await expect(page.getByText("This sign-in link was already used or has expired.", { exact: false })).toBeVisible();
});
