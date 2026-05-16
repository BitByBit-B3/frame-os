import { test, expect } from "@playwright/test";
import { apiCreateProject, backendAvailable, gotoSplash } from "./helpers";

test.describe("Splash view", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("renders headline + subhead", async ({ page }) => {
    await gotoSplash(page);
    await expect(
      page.getByRole("heading", { name: "Open a project" }),
    ).toBeVisible();
    await expect(
      page.getByText("Chat-first AI video editor"),
    ).toBeVisible();
  });

  test("shows New project / Open existing / Try the sample launch cards", async ({
    page,
  }) => {
    await gotoSplash(page);
    await expect(page.getByRole("button", { name: /New project/ })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Open existing/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Try the sample/ }),
    ).toBeVisible();
  });

  test("drop zone visible with accepted formats hint", async ({ page }) => {
    await gotoSplash(page);
    await expect(page.getByText("Drop video here")).toBeVisible();
    await expect(
      page.getByText("MP4 · MOV · MKV · WebM · ProRes").first(),
    ).toBeVisible();
  });

  test("recent column header + filter input visible", async ({ page }) => {
    await gotoSplash(page);
    await expect(page.getByText("Recent", { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder("Filter")).toBeVisible();
  });

  test("clicking New project navigates to wizard step 1 (Drop)", async ({
    page,
  }) => {
    await gotoSplash(page);
    await page.getByRole("button", { name: /New project/ }).click();
    await expect(
      page.getByRole("heading", { name: "Drop a video" }),
    ).toBeVisible({ timeout: 5_000 });
  });

  test("clicking Try the sample also enters wizard", async ({ page }) => {
    await gotoSplash(page);
    await page.getByRole("button", { name: /Try the sample/ }).click();
    await expect(
      page.getByRole("heading", { name: "Drop a video" }),
    ).toBeVisible({ timeout: 5_000 });
  });

  test("recent project click navigates to editor", async ({ page, request }) => {
    const created = await apiCreateProject(request, `splash-recent-${Date.now()}`);
    await gotoSplash(page);
    await expect(
      page.getByRole("button", { name: new RegExp(created.name) }),
    ).toBeVisible({ timeout: 5_000 });
    await page.getByRole("button", { name: new RegExp(created.name) }).click();
    await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible({
      timeout: 5_000,
    });
  });

  test("filter input narrows the recent project list", async ({
    page,
    request,
  }) => {
    const stamp = Date.now();
    const alpha = await apiCreateProject(request, `splash-alpha-${stamp}`);
    const beta = await apiCreateProject(request, `splash-beta-${stamp}`);
    await gotoSplash(page);
    await expect(
      page.getByRole("button", { name: new RegExp(alpha.name) }),
    ).toBeVisible({ timeout: 5_000 });
    await expect(
      page.getByRole("button", { name: new RegExp(beta.name) }),
    ).toBeVisible({ timeout: 5_000 });
    await page.getByPlaceholder("Filter").fill(`alpha-${stamp}`);
    await expect(
      page.getByRole("button", { name: new RegExp(alpha.name) }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: new RegExp(beta.name) }),
    ).toBeHidden();
  });
});
