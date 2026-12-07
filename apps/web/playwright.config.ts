import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run the real stack: the API (PostgreSQL and Kafka from infra/compose.yaml)
// and a production build of the web. Locally, servers already running are reused.
const webUrl = process.env.E2E_WEB_URL ?? "http://localhost:3000";
const apiUrl = process.env.E2E_API_URL ?? "http://localhost:8080";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `${webUrl}/waitless/`,
    locale: "en-US",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "cd ../.. && ./gradlew :apps:api:bootRun --no-configuration-cache",
      url: `${apiUrl}/actuator/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      stdout: process.env.CI ? "pipe" : "ignore",
    },
    {
      command: "pnpm build && pnpm start",
      url: `${webUrl}/waitless`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: { NEXT_PUBLIC_API_URL: apiUrl },
    },
  ],
});
