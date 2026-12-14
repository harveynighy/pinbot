import { expect, test } from "@playwright/test";

test("the widget shows its Feedback button on a website", async ({ page }) => {
  await page.goto("http://localhost:5174");

  const host = page.locator("[data-pinbot]");
  await expect(host).toBeAttached();

  // Playwright looks inside open shadow roots, so this finds the widget's button.
  await expect(host.getByRole("button", { name: "Feedback" })).toBeVisible();
});
