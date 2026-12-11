// SPDX-License-Identifier: AGPL-3.0-only
import { defineConfig, devices } from "@playwright/test";

// The tests run against the real server binary, which serves the widget and
// the demo page. It needs PostgreSQL: set DATABASE_URL, or run one that
// accepts the default below (`docker compose up db` does).
const PORT = 8080;

export default defineConfig({
  testDir: "./tests",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    // Lets you use a browser that is already installed instead of Playwright's own.
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "cargo run --locked -p pinbot-server",
    cwd: "..",
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    // The first run compiles the server.
    timeout: 300_000,
    env: {
      DATABASE_URL: process.env.DATABASE_URL ?? "postgres://pinbot:pinbot@localhost:5432/pinbot",
      PINBOT_PORT: String(PORT),
    },
  },
});
