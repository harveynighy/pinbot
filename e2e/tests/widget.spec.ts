// SPDX-License-Identifier: AGPL-3.0-only
import { expect, test } from "@playwright/test";

test("the widget shows its launcher and toggles picking", async ({ page }) => {
  await page.goto("/");
  // Playwright's locators reach into open shadow roots.
  const launcher = page.getByRole("button", { name: "+ Leave feedback" });
  await expect(launcher).toBeVisible();
  await launcher.click();
  await expect(page.getByRole("button", { name: "Cancel" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
