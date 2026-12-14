import { defineConfig, devices } from "@playwright/test";

const ci = Boolean(process.env.CI);

export default defineConfig({
  testDir: "tests",
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "on-first-retry",
    // Use a Chromium that's already installed instead of Playwright's own, if set.
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Start the widget's test page and the dashboard with Vite before the tests.
  webServer: [
    {
      command:
        "pnpm --filter @pinbot/widget exec vite --port 5174 --strictPort",
      url: "http://localhost:5174",
      reuseExistingServer: !ci,
    },
    {
      command:
        "pnpm --filter @pinbot/dashboard exec vite --port 5173 --strictPort",
      url: "http://localhost:5173",
      reuseExistingServer: !ci,
    },
  ],
});
