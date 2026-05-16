import { test, expect } from "@playwright/test";

test("auto-edit response structure", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto("http://localhost:1420");
  
  const smallAssetId = "2ccb927d-c418-4f22-b6be-34dd706cf8be";

  const response = await page.evaluate(async (assetId) => {
    const r = await fetch("http://localhost:30080/auto-edit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ asset_id: assetId, goal: "make a 15s short" }),
    });
    const json = await r.json();
    return json;
  }, smallAssetId);

  console.log("RESPONSE KEYS:", Object.keys(response));
  console.log("TIMELINE:", JSON.stringify(response.timeline, null, 2).substring(0, 500));
  
  expect(response.timeline).toBeDefined();
  expect(response.timeline.tracks).toBeDefined();
  expect(Array.isArray(response.timeline.tracks)).toBe(true);
  expect(response.timeline.tracks.length).toBeGreaterThan(0);
  
  await context.close();
});
