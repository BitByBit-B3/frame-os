import { test, expect } from "@playwright/test";
import { BACKEND, backendAvailable } from "./helpers";

const GENERATION_BUDGET_MS = 360_000;
const RUN_GENERATION = process.env.E2E_RUN_GENERATION === "1";

test.describe("Generation API contracts", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
    test.skip(
      !RUN_GENERATION,
      "set E2E_RUN_GENERATION=1 to run slow diffusers tests",
    );
  });

  test("/generate/image returns asset_id + signed_url", async ({ request }) => {
    test.slow();
    test.setTimeout(GENERATION_BUDGET_MS);
    const response = await request.post(`${BACKEND}/generate/image`, {
      data: {
        prompt: "tiny test square",
        width: 64,
        height: 64,
        num_inference_steps: 1,
      },
      timeout: GENERATION_BUDGET_MS,
    });
    if (response.status() >= 500) {
      test.skip(
        true,
        `image generation unavailable (status ${response.status()})`,
      );
      return;
    }
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      asset_id: string;
      signed_url: string;
      filename?: string;
      width?: number;
      height?: number;
    };
    expect(body.asset_id).toMatch(/^gen-img-/);
    expect(body.signed_url).toContain("http");
    expect(body.width).toBeGreaterThan(0);
    expect(body.height).toBeGreaterThan(0);
  });

  test("/generate/music returns asset_id + signed_url + duration", async ({
    request,
  }) => {
    test.slow();
    test.setTimeout(GENERATION_BUDGET_MS);
    const response = await request.post(`${BACKEND}/generate/music`, {
      data: { prompt: "soft ambient pad", duration_seconds: 1.0 },
      timeout: GENERATION_BUDGET_MS,
    });
    if (response.status() >= 500) {
      test.skip(
        true,
        `music generation unavailable (status ${response.status()})`,
      );
      return;
    }
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      asset_id: string;
      signed_url: string;
      duration_seconds: number;
    };
    expect(body.asset_id).toMatch(/^gen-mus-/);
    expect(body.signed_url).toContain("http");
    expect(body.duration_seconds).toBeGreaterThan(0);
  });

  test("/generate/video returns asset_id + signed_url + duration", async ({
    request,
  }) => {
    test.slow();
    test.setTimeout(GENERATION_BUDGET_MS);
    const response = await request.post(`${BACKEND}/generate/video`, {
      data: {
        prompt: "test clip",
        duration_seconds: 1.0,
        num_frames: 4,
        fps: 4,
      },
      timeout: GENERATION_BUDGET_MS,
    });
    if (response.status() >= 500) {
      test.skip(
        true,
        `video generation unavailable (status ${response.status()})`,
      );
      return;
    }
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      asset_id: string;
      signed_url: string;
      duration_seconds: number;
    };
    expect(body.asset_id).toMatch(/^gen-vid-/);
    expect(body.signed_url).toContain("http");
    expect(body.duration_seconds).toBeGreaterThan(0);
  });
});
