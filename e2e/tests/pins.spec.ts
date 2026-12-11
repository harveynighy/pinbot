// SPDX-License-Identifier: AGPL-3.0-only
import { expect, test, type Page } from "@playwright/test";

// Each test gets its own page address, so pins from earlier runs don't show.
const demoPage = () => `/demo/?run=${crypto.randomUUID()}`;

async function dropPin(page: Page, target: string, comment: string) {
  // Playwright's locators reach into the widget's open shadow root.
  await page.getByRole("button", { name: "+ Leave feedback" }).click();
  await page.locator(target).click();
  await page.getByLabel("Comment").fill(comment);
  await page.getByRole("button", { name: "Save pin" }).click();
  await expect(page.getByRole("form", { name: "New pin" })).toBeHidden();
}

test("the launcher toggles picking", async ({ page }) => {
  await page.goto(demoPage());
  await page.getByRole("button", { name: "+ Leave feedback" }).click();
  await expect(page.getByRole("button", { name: "Cancel" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("status")).toContainText("Click the part of the page");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "+ Leave feedback" })).toBeVisible();
});

test("a pin persists across reloads and appears live in another tab", async ({ context }) => {
  const url = demoPage();
  const first = await context.newPage();
  const second = await context.newPage();
  await first.goto(url);
  await second.goto(url);

  await dropPin(first, "#headline", "Can this headline be shorter?");
  await expect(first.getByRole("button", { name: "Pin 1" })).toBeVisible();

  // The marker sits on the element's top-left corner.
  const marker = (await first.getByRole("button", { name: "Pin 1" }).boundingBox())!;
  const headline = (await first.locator("#headline").boundingBox())!;
  expect(Math.abs(marker.x + marker.width / 2 - headline.x)).toBeLessThan(4);
  expect(Math.abs(marker.y + marker.height / 2 - headline.y)).toBeLessThan(4);

  // The second tab gets it over the WebSocket, without reloading.
  await expect(second.getByRole("button", { name: "Pin 1" })).toBeVisible();
  await second.getByRole("button", { name: "Pin 1" }).click();
  await expect(second.getByRole("note")).toHaveText("Can this headline be shorter?");

  await first.reload();
  await expect(first.getByRole("button", { name: "Pin 1" })).toBeVisible();
  await expect(first.getByRole("button", { name: "Pin 2" })).toHaveCount(0);
});

test("picking a link pins it instead of following it", async ({ page }) => {
  await page.goto(demoPage());
  await dropPin(page, "nav a >> nth=0", "Rename to Plans");
  expect(new URL(page.url()).hash).toBe("");
  await expect(page.getByRole("button", { name: "Pin 1" })).toBeVisible();
});
