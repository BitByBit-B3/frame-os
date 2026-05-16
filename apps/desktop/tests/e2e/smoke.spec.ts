import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const BACKEND = "http://localhost:30080";
const SAMPLE = resolve(__dirname, "../fixtures/sample.mp4");

test.describe("UI smoke", () => {
  test("page loads + branding + health badge", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
    await expect(page.locator("header").getByText("FrameOS")).toBeVisible();
    await expect(page.locator("header").getByText(/backend/)).toBeVisible({
      timeout: 10_000,
    });
  });

  test("provider toggle dropdown", async ({ page }) => {
    await page.goto("/");
    await page.locator("header button").filter({ hasText: /Gemini|Local/ }).first().click();
    await expect(page.getByText("Local Ollama")).toBeVisible();
    await expect(page.getByText("cloud, paid, native video")).toBeVisible();
  });

  test("search panel renders", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
    await expect(page.locator('input[placeholder*="search frames"]')).toBeVisible();
  });

  test("crew toggle present in chat header", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Crew/ })).toBeVisible();
  });

  test("crew toggle flips aria-pressed when clicked", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: /Crew/ });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("backend endpoints", () => {
  test("/health 200", async ({ request }) => {
    const r = await request.get(`${BACKEND}/health`);
    expect(r.status()).toBe(200);
    expect((await r.json()).status).toBe("ok");
  });

  test("/providers returns local available", async ({ request }) => {
    const r = await request.get(`${BACKEND}/providers`);
    expect(r.status()).toBe(200);
    const local = (await r.json()).providers.find(
      (p: { name: string }) => p.name === "local",
    );
    expect(local.available).toBe(true);
  });

  test("/assets upload via multipart returns signed url + asset_id", async ({
    request,
  }) => {
    const body = readFileSync(SAMPLE);
    const r = await request.post(`${BACKEND}/assets`, {
      multipart: {
        file: { name: "sample.mp4", mimeType: "video/mp4", buffer: body },
      },
    });
    expect(r.status()).toBe(201);
    const data = await r.json();
    expect(data.asset_id).toBeTruthy();
    expect(data.signed_url).toContain("localhost:30333");
    expect(data.size_bytes).toBeGreaterThan(0);
  });

  test("/auto-edit returns timeline with video clips + captions", async ({
    request,
  }) => {
    const list = await (await request.get(`${BACKEND}/assets`)).json();
    expect(list.length).toBeGreaterThan(0);
    const small = list.reduce(
      (a: { size_bytes: number }, b: { size_bytes: number }) =>
        a.size_bytes < b.size_bytes ? a : b,
    );
    const r = await request.post(`${BACKEND}/auto-edit`, {
      data: { asset_id: small.asset_id, goal: "make a 15s short" },
    });
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body.timeline.duration).toBeGreaterThan(0);
    const video = body.timeline.tracks.find((t: { kind: string }) => t.kind === "video");
    const captions = body.timeline.tracks.find(
      (t: { kind: string }) => t.kind === "captions",
    );
    expect(video.clips.length).toBeGreaterThan(0);
    expect(captions.captions.length).toBeGreaterThan(0);
  });

  test("/export runs ffmpeg and returns a downloadable mp4", async ({
    request,
  }) => {
    const list = await (await request.get(`${BACKEND}/assets`)).json();
    const small = list.reduce(
      (a: { size_bytes: number }, b: { size_bytes: number }) =>
        a.size_bytes < b.size_bytes ? a : b,
    );
    const edit = await (
      await request.post(`${BACKEND}/auto-edit`, {
        data: { asset_id: small.asset_id, goal: "short" },
      })
    ).json();
    const r = await request.post(`${BACKEND}/export`, {
      data: { asset_id: small.asset_id, timeline: edit.timeline },
    });
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body.signed_url).toContain("localhost:30333");
    expect(body.clip_count).toBeGreaterThan(0);
    const head = await request.get(body.signed_url);
    expect(head.status()).toBe(200);
    expect(parseInt(head.headers()["content-length"] ?? "0", 10)).toBeGreaterThan(0);
  });

  test("/chat SSE streams text-delta or tool-call events", async ({
    request,
  }) => {
    const r = await request.post(`${BACKEND}/chat`, {
      data: {
        messages: [{ role: "user", content: "hi just say hello back" }],
        timeline: null,
        asset_id: null,
      },
      headers: { "X-LLM-Provider": "local", Accept: "text/event-stream" },
    });
    expect(r.status()).toBe(200);
    const text = await r.text();
    expect(text).toContain("event: provider");
    expect(text).toMatch(/data: \{.*"type".*\}/);
  }, 60_000);

  test("/crew SSE streams planner + specialist agent events", async ({ request }) => {
    const list = await (await request.get(`${BACKEND}/assets`)).json();
    test.skip(list.length === 0, "no assets uploaded yet");
    const small = list.reduce(
      (a: { size_bytes: number }, b: { size_bytes: number }) =>
        a.size_bytes < b.size_bytes ? a : b,
    );
    const r = await request.post(`${BACKEND}/crew`, {
      data: {
        messages: [{ role: "user", content: "add a caption at 1s saying test" }],
        timeline: null,
        asset_id: small.asset_id,
      },
      headers: { "X-LLM-Provider": "local", Accept: "text/event-stream" },
      timeout: 180_000,
    });
    expect(r.status()).toBe(200);
    const text = await r.text();
    expect(text).toContain("event: provider");
    expect(text).toContain("event: agent-start");
    expect(text).toContain("event: agent-done");
    expect(text).toContain("event: crew-done");
  }, 200_000);

  test("/search returns 200 (empty or hits) without 500", async ({ request }) => {
    const r = await request.post(`${BACKEND}/search`, {
      data: { query: "test", limit: 3 },
    });
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body.query).toBe("test");
    expect(Array.isArray(body.hits)).toBe(true);
  });
});

test.describe("end-to-end UI flow", () => {
  test("clicking a ready asset surfaces a timeline (no auto-edit button needed)", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForTimeout(2000);

    const readyAsset = page
      .locator("button")
      .filter({ hasText: /\.mp4/ })
      .filter({ has: page.locator("svg.lucide-circle-check") })
      .first();

    const count = await readyAsset.count();
    test.skip(count === 0, "no ready asset in registry — upload one first");

    await readyAsset.click({ timeout: 5000 });
    await page.waitForTimeout(2000);

    const playhead = page.locator("text=/^\\d{2}:\\d{2}:\\d{2}/").first();
    await expect(playhead).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("text=no timeline")).toBeHidden();
  });
});
