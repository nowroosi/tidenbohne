import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Same env as the app (Store API URL and access key for test fixtures).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const ci = Boolean(process.env.CI);

/**
 * End-to-end tests against a running Shopware instance. The advisor is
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
        command: ci ? "pnpm start" : "pnpm dev",
        url: baseURL,
        reuseExistingServer: !ci,
        timeout: 120_000,
      },
});
