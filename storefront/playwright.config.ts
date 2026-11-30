import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Same env as the app (Store API URL and access key for test fixtures).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Production build on its own port: dev rendering differs (e.g. streamed status codes).
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3200";
const ci = Boolean(process.env.CI);

/**
 * End-to-end tests of the production build against a running Shopware instance. The advisor is
 * mocked in the browser, so the tests never call the LLM.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: ci ? 2 : undefined,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    locale: "de-DE",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: ci ? "pnpm exec next start -p 3200" : "pnpm build && pnpm exec next start -p 3200",
        url: baseURL,
        reuseExistingServer: !ci,
        timeout: 300_000,
      },
});
