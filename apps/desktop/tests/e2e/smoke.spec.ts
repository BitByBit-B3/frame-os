import { test, expect } from "@playwright/test";
import {
  BACKEND,
  backendAvailable,
  gotoSplash,
  readSample,
  apiSmallestAsset,
} from "./helpers";

test.describe("UI smoke", () => {
  test("splash loads + branding + backend status", async ({ page }) => {
    await gotoSplash(page);
    await expect(
      page.getByRole("heading", { name: "Open a project" }),
    ).toBeVisible();
    await expect(page.locator("header").getByText("FrameOS")).toBeVisible();
    await expect(page.getByText(/Backend healthy|Backend checking|Backend offline/)).toBeVisible({
      timeout: 10_000,
    });
  });

  test("recent project row navigates into editor", async ({ page, request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
    const response = await request.post(`${BACKEND}/projects`, {
      data: { name: `smoke-recent-${Date.now()}`, target_aspect: "16:9" },
    });
    expect(response.status()).toBe(201);
    const created = (await response.json()) as { name: string };
    await gotoSplash(page);
    await expect(
      page.getByRole("button", { name: new RegExp(created.name) }),
    ).toBeVisible({ timeout: 5_000 });
    await page.getByRole("button", { name: new RegExp(created.name) }).click();
    await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible({
      timeout: 5_000,
    });
    await expect(
      page.locator("header").getByRole("button", { name: "Edit", exact: true }),
    ).toBeVisible();
  });
});

test.describe("backend endpoints", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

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
    const body = readSample();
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
    const small = await apiSmallestAsset(request);
    test.skip(small === null, "no assets uploaded yet");
    const r = await request.post(`${BACKEND}/auto-edit`, {
      data: { asset_id: small!.asset_id, goal: "make a 15s short" },
    });
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body.timeline.duration).toBeGreaterThan(0);
    const video = body.timeline.tracks.find(
      (t: { kind: string }) => t.kind === "video",
    );
    const captions = body.timeline.tracks.find(
      (t: { kind: string }) => t.kind === "captions",
    );
    expect(video.clips.length).toBeGreaterThan(0);
    expect(captions.captions.length).toBeGreaterThan(0);
  });

  test("/export runs ffmpeg and returns a downloadable mp4", async ({
    request,
  }) => {
    const small = await apiSmallestAsset(request);
    test.skip(small === null, "no assets uploaded yet");
    const edit = await (
      await request.post(`${BACKEND}/auto-edit`, {
        data: { asset_id: small!.asset_id, goal: "short" },
      })
    ).json();
    const r = await request.post(`${BACKEND}/export`, {
      data: { asset_id: small!.asset_id, timeline: edit.timeline },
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
  });

  test("/crew SSE streams planner + specialist agent events", async ({
    request,
  }) => {
    const small = await apiSmallestAsset(request);
    test.skip(small === null, "no assets uploaded yet");
    const r = await request.post(`${BACKEND}/crew`, {
      data: {
        messages: [{ role: "user", content: "add a caption at 1s saying test" }],
        timeline: null,
        asset_id: small!.asset_id,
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
  });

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
