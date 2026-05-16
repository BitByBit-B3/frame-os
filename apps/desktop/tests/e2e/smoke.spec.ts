import { test, expect } from "@playwright/test";

const BACKEND = "http://localhost:30080";

test.describe("FrameOS smoke", () => {
  test("page loads with FrameOS branding + backend health badge", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
    await expect(page.locator("header").getByText("FrameOS")).toBeVisible();
    await expect(page.locator("header").getByText(/backend/)).toBeVisible({
      timeout: 10_000,
    });
  });

  test("provider toggle dropdown shows gemini + local", async ({ page }) => {
    await page.goto("/");
    const toggle = page
      .locator("header button")
      .filter({ hasText: /Gemini|Local/ })
      .first();
    await toggle.click();
    await expect(page.getByText("Local Ollama")).toBeVisible();
    await expect(page.getByText("cloud, paid, native video")).toBeVisible();
  });

  test("assets list shows existing uploads", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(2000);
    const assetRows = page.locator("[class*='font-mono']").filter({ hasText: /\.mp4/ });
    expect(await assetRows.count()).toBeGreaterThan(0);
  });

  test("search panel renders with placeholder", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
    await expect(
      page.locator('input[placeholder*="search frames"]'),
    ).toBeVisible();
  });

  test("auto-edit modal opens with presets", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1500);
    const firstAsset = page
      .locator("button")
      .filter({ hasText: /\.mp4/ })
      .first();
    if ((await firstAsset.count()) > 0) {
      await firstAsset.click();
    }
    await page.getByRole("button", { name: /Auto-Edit/ }).click();
    await expect(
      page.locator('textarea[placeholder*="viral hook"]'),
    ).toBeVisible();
    await expect(
      page.getByText("podcast to 3 vertical shorts under 60s each"),
    ).toBeVisible();
  });

  test("backend /providers returns local available", async ({ request }) => {
    const response = await request.get(`${BACKEND}/providers`);
    expect(response.status()).toBe(200);
    const data = await response.json();
    const local = data.providers.find(
      (p: { name: string }) => p.name === "local",
    );
    expect(local).toBeDefined();
    expect(local.available).toBe(true);
  });

  test("backend /auto-edit returns timeline with clips for smallest asset", async ({
    request,
  }) => {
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
