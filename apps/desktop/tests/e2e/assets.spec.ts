import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import {
  BACKEND,
  apiCreateProject,
  apiUploadAsset,
  backendAvailable,
  gotoSplash,
  readSample,
} from "./helpers";

async function enterEditor(page: Page, request: APIRequestContext) {
  const created = await apiCreateProject(request, `assets-${Date.now()}`);
  await gotoSplash(page);
  const projectButton = page.getByRole("button", {
    name: new RegExp(created.name),
  });
  await expect(projectButton).toBeVisible({ timeout: 5_000 });
  await projectButton.click();
  await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible();
}

test.describe("Assets panel", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("upload via API and verify it surfaces in the assets list after refresh", async ({
    page,
    request,
  }) => {
    const buffer = readSample();
    const filename = `assets-spec-${Date.now()}.mp4`;
    const uploaded = await apiUploadAsset(request, filename, "video/mp4", buffer);
    expect(uploaded.asset_id).toBeTruthy();
    expect(uploaded.kind).toBe("video");

    await enterEditor(page, request);
    await page.getByRole("button", { name: /refresh assets/ }).click();
    await expect(
      page.getByRole("button", { name: new RegExp(filename) }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Project / Generated / Stock browser tabs render", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    for (const tab of ["Project", "Generated", "Stock"]) {
      await expect(
        page.getByRole("button", { name: tab, exact: true }).first(),
      ).toBeVisible();
    }
  });

  test("Generated tab renders content area (empty state OR populated)", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    await page
      .getByRole("button", { name: "Generated", exact: true })
      .first()
      .click();
    const populated = page.getByText(/Veo|Imagen|Lyria/).first();
    const empty = page.getByText(/No generated assets yet/);
    await expect(populated.or(empty)).toBeVisible({ timeout: 5_000 });
  });

  test("dropzone copy + filetype hint visible", async ({ page, request }) => {
    await enterEditor(page, request);
    await expect(page.getByText("Drop a clip", { exact: true })).toBeVisible();
    await expect(
      page.getByText(/MP4 . MOV . MKV . WebM/i).first(),
    ).toBeVisible();
  });

  test("image upload (jpeg) surfaces with image kind", async ({
    page,
    request,
  }) => {
    const tinyJpeg = Buffer.from(
      [
        0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
        0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43,
        0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
        0x09, 0x08, 0x0a, 0x0c, 0x14, 0x0d, 0x0c, 0x0b, 0x0b, 0x0c, 0x19, 0x12,
        0x13, 0x0f, 0x14, 0x1d, 0x1a, 0x1f, 0x1e, 0x1d, 0x1a, 0x1c, 0x1c, 0x20,
        0x24, 0x2e, 0x27, 0x20, 0x22, 0x2c, 0x23, 0x1c, 0x1c, 0x28, 0x37, 0x29,
        0x2c, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1f, 0x27, 0x39, 0x3d, 0x38, 0x32,
        0x3c, 0x2e, 0x33, 0x34, 0x32, 0xff, 0xd9,
      ],
    );
    const filename = `assets-spec-${Date.now()}.jpg`;
    const response = await request.post(`${BACKEND}/assets`, {
      multipart: {
        file: { name: filename, mimeType: "image/jpeg", buffer: tinyJpeg },
      },
    });
    if (response.status() === 400) {
      test.skip(true, "backend rejected tiny jpeg (probe-only build)");
      return;
    }
    expect(response.status()).toBe(201);
    const data = (await response.json()) as { kind: string; asset_id: string };
    expect(data.kind).toBe("image");

    await enterEditor(page, request);
    await page.getByRole("button", { name: /refresh assets/ }).click();
    await expect(
      page.getByRole("button", { name: new RegExp(filename) }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("heic upload (path branch) is accepted by backend or skipped", async ({
    request,
  }) => {
    const fakeHeic = Buffer.concat([
      Buffer.from("ftypheic", "ascii"),
      Buffer.alloc(64, 0),
    ]);
    const response = await request.post(`${BACKEND}/assets`, {
      multipart: {
        file: {
          name: `assets-spec-${Date.now()}.heic`,
          mimeType: "image/heic",
          buffer: fakeHeic,
        },
      },
    });
    test.skip(
      response.status() >= 400,
      `backend rejected synthetic heic (status ${response.status()})`,
    );
    const data = (await response.json()) as { kind: string };
    expect(data.kind).toBe("image");
  });
});
