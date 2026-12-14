import { expect, test } from "@playwright/test";

test("the dashboard shows the PinBot heading", async ({ page }) => {
  await page.goto("http://localhost:5173");

  await expect(
    page.getByRole("heading", { level: 1, name: "PinBot" }),
  ).toBeVisible();
});
