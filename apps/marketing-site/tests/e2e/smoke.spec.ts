import { test, expect } from "@playwright/test";

test("home page loads with all sections reachable", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.goto("/");
  await expect(page.locator(".fr-hero-wordmark")).toHaveText("FrameOS");
  await expect(page.locator("#pain h2")).toContainText("47 clips");
  await expect(page.locator("#shift h2")).toContainText("You talk");
  await expect(page.locator("#crew h2")).toContainText("Meet the crew");
  await expect(page.locator("#powered-by h2")).toContainText("Your keys");
  await expect(page.locator("#cta h2")).toContainText("Ship a video this weekend");

  await page.locator("a[href='#cta']").first().click();
  await page.waitForTimeout(800);
  expect(await page.locator("#cta").isVisible()).toBe(true);

  const filtered = consoleErrors.filter((e) => !/wrangler|cf-typegen|three/i.test(e));
  expect(filtered).toEqual([]);
});
