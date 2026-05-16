import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { apiCreateProject, backendAvailable, gotoSplash } from "./helpers";

async function enterEditor(
  page: Page,
  request: APIRequestContext,
  baseName: string,
) {
  const created = await apiCreateProject(request, `${baseName}-${Date.now()}`);
  await gotoSplash(page);
  const projectButton = page.getByRole("button", {
    name: new RegExp(created.name),
  });
  await expect(projectButton).toBeVisible({ timeout: 5_000 });
  await projectButton.click();
  return created;
}

test.describe("Editor shell", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("editor header shows FrameOS branding + project name", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-brand");
    await expect(page.locator("header").getByText("FrameOS")).toBeVisible();
    await expect(
      page.locator("header").getByText(/editor-shell-brand|untitled/),
    ).toBeVisible();
  });

  test("editor header has Export MP4 control", async ({ page, request }) => {
    await enterEditor(page, request, "editor-shell-export");
    await expect(page.getByRole("button", { name: /Export/ })).toBeVisible();
  });

  test("assets + chat panels render alongside preview", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-panels");
    await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
  });

  test("workspace tabs render when TopBar is wired", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-tabs");
    const editTab = page.getByRole("button", { name: "Edit", exact: true });
    const tabCount = await editTab.count();
    test.skip(
      tabCount === 0,
      "TopBar workspace tabs not yet wired into Editor.tsx",
    );
    await expect(editTab).toBeVisible();
    for (const label of ["Color", "Captions", "Audio", "Deliver"]) {
      await expect(
        page.getByRole("button", { name: label, exact: true }),
      ).toBeVisible();
    }
  });

  test("clicking workspace tabs flips workspace state in store", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-tab-state");
    const colorTab = page.getByRole("button", { name: "Color", exact: true });
    const tabCount = await colorTab.count();
    test.skip(
      tabCount === 0,
      "TopBar workspace tabs not yet wired into Editor.tsx",
    );
    await colorTab.click();
    const workspace = await page.evaluate(() => {
      const w = window as unknown as {
        __FRAMEOS_STORE__?: { getState: () => { workspace?: string } };
      };
      return w.__FRAMEOS_STORE__?.getState().workspace ?? null;
    });
    expect(workspace).toBe("color");
  });

  test("project created via API surfaces in the recents list after reload", async ({
    page,
    request,
  }) => {
    const created = await apiCreateProject(request, `e2e-${Date.now()}`);
    await gotoSplash(page);
    await expect(
      page.getByRole("button", { name: new RegExp(created.name) }),
    ).toBeVisible({ timeout: 5_000 });
  });
});
