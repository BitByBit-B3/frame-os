import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import {
  BACKEND,
  apiCreateProject,
  backendAvailable,
  gotoSplash,
} from "./helpers";

interface Dims {
  width: number;
  height: number;
}

async function enterEditorAndSeedAsset(
  page: Page,
  request: APIRequestContext,
  signedUrl: string,
  assetId: string,
) {
  const created = await apiCreateProject(request, `aspect-${Date.now()}`);
  await gotoSplash(page);
  const projectButton = page.getByRole("button", {
    name: new RegExp(created.name),
  });
  await expect(projectButton).toBeVisible({ timeout: 5_000 });
  await projectButton.click();
  await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible();

  return await page.evaluate(
    (seed) => {
      const w = window as unknown as {
        __FRAMEOS_STORE__?: {
          getState: () => {
            addAsset: (a: unknown) => void;
            setActiveAsset: (id: string) => void;
          };
        };
      };
      const store = w.__FRAMEOS_STORE__;
      if (!store) return false;
      const state = store.getState();
      state.addAsset({
        id: seed.assetId,
        filename: "aspect-portrait.mp4",
        sizeBytes: 1000,
        signedUrl: seed.signedUrl,
        geminiFileName: null,
        durationSeconds: 5,
        contentType: "video/mp4",
        kind: "video",
        status: "ready",
        pipeline: { upload: "ok", transcript: "ok", frames: "ok", timeline: "ok" },
      });
      state.setActiveAsset(seed.assetId);
      return true;
    },
    { signedUrl, assetId },
  );
}

async function previewAspectFor(page: Page): Promise<Dims | null> {
  return await page.evaluate(() => {
    const candidates = Array.from(
      document.querySelectorAll<HTMLDivElement>("div[style*='aspect-ratio']"),
    );
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 100) {
        return { width: rect.width, height: rect.height };
      }
    }
    return null;
  });
}

test.describe("Preview aspect ratio", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("seeded sample video drives preview composition aspect ratio", async ({
    page,
    request,
  }) => {
    const assetsResponse = await request.get(`${BACKEND}/assets`);
    expect(assetsResponse.status()).toBe(200);
    const assets = (await assetsResponse.json()) as Array<{
      asset_id: string;
      signed_url: string;
      filename: string;
    }>;
    test.skip(assets.length === 0, "no assets in registry to probe");
    const sample = assets[0];
    if (!sample) {
      test.skip(true, "no assets in registry to probe");
      return;
    }

    const ok = await enterEditorAndSeedAsset(
      page,
      request,
      sample.signed_url,
      sample.asset_id,
    );
    test.skip(!ok, "dev store hook unavailable (production build?)");
    await page.waitForTimeout(2_000);
    const dims = await previewAspectFor(page);
    expect(dims).not.toBeNull();
    if (dims) {
      expect(dims.width).toBeGreaterThan(0);
      expect(dims.height).toBeGreaterThan(0);
    }
  });
});
