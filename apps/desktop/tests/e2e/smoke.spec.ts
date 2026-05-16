import { test, expect } from "@playwright/test";

const BACKEND = "http://localhost:30080";

test.describe("FrameOS smoke", () => {
  test("page loads with FrameOS branding + backend health badge", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("text=FrameOS").first()).toBeVisible();
    await expect(page.locator("text=Assets")).toBeVisible();
    await expect(page.locator("text=Chat")).toBeVisible();
    const healthBadge = page.locator("header >> text=/backend/");
    await expect(healthBadge).toBeVisible({ timeout: 10_000 });
  });

  test("provider toggle dropdown shows gemini + local", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator("button").filter({ hasText: /Gemini|Local/ }).first();
    await toggle.click();
    await expect(page.locator("text=Local Ollama")).toBeVisible();
    await expect(page.locator("text=cloud, paid, native video")).toBeVisible();
  });

  test("assets list shows existing uploads", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(2000);
    const assetButtons = page.locator("div").filter({ hasText: /\.mp4/ });
    expect(await assetButtons.count()).toBeGreaterThan(0);
  });

  test("search panel renders with placeholder", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("text=Search")).toBeVisible();
    await expect(
      page.locator('input[placeholder*="search frames"]'),
    ).toBeVisible();
  });

  test("auto-edit modal opens with presets", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1500);
    const assetButton = page.locator("button").filter({ hasText: /\.mp4/ }).first();
    if ((await assetButton.count()) > 0) {
      await assetButton.click();
    }
    await page.locator("button", { hasText: "Auto-Edit" }).click();
    await expect(page.locator('textarea[placeholder*="viral hook"]')).toBeVisible();
    await expect(page.locator("text=podcast to 3 vertical shorts under 60s each")).toBeVisible();
  });

  test("backend /providers returns local available", async ({ request }) => {
    const response = await request.get(`${BACKEND}/providers`);
    expect(response.status()).toBe(200);
    const data = await response.json();
    const local = data.providers.find((p: { name: string }) => p.name === "local");
    expect(local).toBeDefined();
    expect(local.available).toBe(true);
  });

  test("backend /auto-edit returns timeline with clips for smallest asset", async ({ request }) => {
    const assetsResp = await request.get(`${BACKEND}/assets`);
    const assets = await assetsResp.json();
    expect(assets.length).toBeGreaterThan(0);
    const small = assets.reduce(
      (a: { size_bytes: number }, b: { size_bytes: number }) =>
        a.size_bytes < b.size_bytes ? a : b,
    );
    const editResp = await request.post(`${BACKEND}/auto-edit`, {
      data: { asset_id: small.asset_id, goal: "make a 15s short" },
    });
    expect(editResp.status()).toBe(200);
    const body = await editResp.json();
    expect(body.timeline).toBeDefined();
    expect(body.timeline.duration).toBeGreaterThan(0);
    expect(body.timeline.tracks.length).toBeGreaterThan(0);
    const videoTrack = body.timeline.tracks.find(
      (t: { kind: string }) => t.kind === "video",
    );
    expect(videoTrack.clips.length).toBeGreaterThan(0);
  });
});
