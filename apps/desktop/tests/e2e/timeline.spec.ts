import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { apiCreateProject, backendAvailable, gotoSplash } from "./helpers";

interface SeedTimelineArgs {
  assetId: string;
  signedUrl: string;
}

async function seedEditorWithTimeline(
  page: Page,
  request: APIRequestContext,
  args: SeedTimelineArgs,
) {
  const created = await apiCreateProject(request, `timeline-${Date.now()}`);
  await gotoSplash(page);
  const projectButton = page.getByRole("button", {
    name: new RegExp(created.name),
  });
  await expect(projectButton).toBeVisible({ timeout: 5_000 });
  await projectButton.click();
  await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible();

  const seeded = await page.evaluate((seed) => {
    const w = window as unknown as {
      __FRAMEOS_STORE__?: {
        getState: () => {
          addAsset: (a: unknown) => void;
          setActiveAsset: (id: string) => void;
          setTimeline: (t: unknown) => void;
        };
      };
    };
    const store = w.__FRAMEOS_STORE__;
    if (!store) return false;
    const state = store.getState();
    state.addAsset({
      id: seed.assetId,
      filename: "fixture.mp4",
      sizeBytes: 1000,
      signedUrl: seed.signedUrl,
      geminiFileName: null,
      durationSeconds: 30,
      contentType: "video/mp4",
      kind: "video",
      status: "ready",
      pipeline: { upload: "ok", transcript: "ok", frames: "ok", timeline: "ok" },
    });
    state.setActiveAsset(seed.assetId);
    state.setTimeline({
      duration: 30,
      tracks: [
        {
          kind: "video",
          clips: [
            { id: "c0", source: seed.assetId, in: 0, out: 6, start: 0 },
            { id: "c1", source: seed.assetId, in: 6, out: 12, start: 6 },
          ],
        },
        {
          kind: "broll",
          broll: [{ id: "b0", prompt: "test b-roll", start: 12, duration: 4 }],
        },
        {
          kind: "image",
          image_stills: [
            { id: "i0", source: seed.assetId, start: 16, duration: 3 },
          ],
        },
        {
          kind: "captions",
          captions: [
            { text: "hello world", start: 0.5, end: 2.5, style: "default" },
            { text: "second caption", start: 3, end: 5, style: "highlight" },
          ],
        },
        {
          kind: "audio",
          clips: [{ id: "a0", source: seed.assetId, in: 0, out: 10, start: 0 }],
        },
        {
          kind: "music",
          music: [{ id: "m0", prompt: "upbeat", start: 0, duration: 30 }],
        },
      ],
      metadata: {
        target_aspect: "16:9",
        target_duration: 30,
        retention: [0.9, 0.8, 0.6, 0.7, 0.5, 0.55, 0.4, 0.35, 0.3, 0.2],
        heatmap: [0.5, 0.3, -0.2, 0.4, 0.1, -0.1, 0.2, 0.0, -0.3, 0.5],
        markers: [
          { frame: 5, name: "hook", color: "blue" },
          { frame: 15, name: "climax", color: "green" },
        ],
      },
    });
    return true;
  }, args);
  return seeded as boolean;
}

test.describe("Timeline rendering", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("timeline renders track headers V1 / V2 / V3 / C1 / A1 / A2 from seeded state", async ({
    page,
    request,
  }) => {
    const ok = await seedEditorWithTimeline(page, request, {
      assetId: "timeline-seed-asset",
      signedUrl: "http://localhost:30333/timeline-fixture.mp4",
    });
    test.skip(!ok, "dev store hook unavailable (production build?)");

    for (const label of ["V1", "V2", "V3", "C1", "A1", "A2"]) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible({
        timeout: 5_000,
      });
    }
  });

  test("retention overlay svg exists in ruler when timeline has retention data", async ({
    page,
    request,
  }) => {
    const ok = await seedEditorWithTimeline(page, request, {
      assetId: "timeline-seed-retention",
      signedUrl: "http://localhost:30333/timeline-fixture.mp4",
    });
    test.skip(!ok, "dev store hook unavailable (production build?)");

    const retentionPoly = page.locator("polygon[fill='url(#retGrad)']");
    await expect(retentionPoly.first()).toBeVisible({ timeout: 5_000 });
  });

  test("heatmap strip renders below ruler when seeded", async ({
    page,
    request,
  }) => {
    const ok = await seedEditorWithTimeline(page, request, {
      assetId: "timeline-seed-heatmap",
      signedUrl: "http://localhost:30333/timeline-fixture.mp4",
    });
    test.skip(!ok, "dev store hook unavailable (production build?)");
    const heatmapStrip = page.locator("polyline").first();
    await expect(heatmapStrip).toBeVisible({ timeout: 5_000 });
  });

  test("minimap renders when in edit workspace with a populated timeline", async ({
    page,
    request,
  }) => {
    const ok = await seedEditorWithTimeline(page, request, {
      assetId: "timeline-seed-minimap",
      signedUrl: "http://localhost:30333/timeline-fixture.mp4",
    });
    test.skip(!ok, "dev store hook unavailable (production build?)");
    await expect(page.getByText("Overview", { exact: true })).toBeVisible({
      timeout: 5_000,
    });
  });

  test("timeline toolbar exposes select/razor/ripple/slip tools", async ({
    page,
    request,
  }) => {
    const ok = await seedEditorWithTimeline(page, request, {
      assetId: "timeline-toolbar-asset",
      signedUrl: "http://localhost:30333/timeline-fixture.mp4",
    });
    test.skip(!ok, "dev store hook unavailable (production build?)");

    for (const tool of ["Selection (V)", "Razor (C)", "Ripple (B)", "Slip (Y)"]) {
      await expect(page.getByRole("button", { name: tool })).toBeVisible();
    }
  });
});
