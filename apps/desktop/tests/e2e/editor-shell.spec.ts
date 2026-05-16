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

  test("TopBar shows logo + project name + workspace tabs", async ({
    page,
    request,
  }) => {
    const created = await enterEditor(page, request, "editor-shell-topbar");
    const banner = page.locator("header");
    await expect(banner.getByText(created.name).first()).toBeVisible({
      timeout: 5_000,
    });
    for (const tab of ["Edit", "Color", "Captions", "Audio", "Deliver"]) {
      await expect(
        banner.getByRole("button", { name: tab, exact: true }),
      ).toBeVisible();
    }
  });

  test("Back-to-projects button returns to splash", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-back");
    await page.locator("header button[title='Back to projects']").click();
    await expect(
      page.getByRole("heading", { name: "Open a project" }),
    ).toBeVisible({ timeout: 5_000 });
  });

  test("Export button visible in TopBar", async ({ page, request }) => {
    await enterEditor(page, request, "editor-shell-export");
    await expect(
      page.locator("header").getByRole("button", { name: /Export/ }),
    ).toBeVisible();
  });

  test("AssetBrowser, EditStage, and RightRail render in Edit workspace", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-grid");
    await expect(
      page.getByRole("button", { name: /Project$/ }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Program" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Chat" }).first(),
    ).toBeVisible();
  });

  test("Assets heading + dropzone + SearchPanel render in the AssetBrowser project tab", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-assets");
    await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
  });

  test("workspace tab click changes the workspace store value", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-tab-state");
    const colorTab = page
      .locator("header")
      .getByRole("button", { name: "Color", exact: true });
    await colorTab.click();
    const workspace = await page.evaluate(() => {
      const w = window as unknown as {
        __FRAMEOS_STORE__?: { getState: () => { workspace?: string } };
      };
      return w.__FRAMEOS_STORE__?.getState().workspace ?? null;
    });
    expect(workspace).toBe("color");
  });

  test("clicking Captions tab swaps the workspace mode", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-captions");
    await page
      .locator("header")
      .getByRole("button", { name: "Captions", exact: true })
      .click();
    const workspace = await page.evaluate(() => {
      const w = window as unknown as {
        __FRAMEOS_STORE__?: { getState: () => { workspace?: string } };
      };
      return w.__FRAMEOS_STORE__?.getState().workspace ?? null;
    });
    expect(workspace).toBe("captions");
  });

  test("clicking Audio + Deliver workspace tabs flips the store", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request, "editor-shell-audio-deliver");
    await page
      .locator("header")
      .getByRole("button", { name: "Audio", exact: true })
      .click();
    let workspace = await page.evaluate(() => {
      const w = window as unknown as {
        __FRAMEOS_STORE__?: { getState: () => { workspace?: string } };
      };
      return w.__FRAMEOS_STORE__?.getState().workspace ?? null;
    });
    expect(workspace).toBe("audio");
    await page
      .locator("header")
      .getByRole("button", { name: "Deliver", exact: true })
      .click();
    workspace = await page.evaluate(() => {
      const w = window as unknown as {
        __FRAMEOS_STORE__?: { getState: () => { workspace?: string } };
      };
      return w.__FRAMEOS_STORE__?.getState().workspace ?? null;
    });
    expect(workspace).toBe("deliver");
  });

  test("project created via API surfaces in the recents list after reload", async ({
    page,
    request,
  }) => {
    const created = await apiCreateProject(request, `e2e-recents-${Date.now()}`);
    await gotoSplash(page);
    await expect(
      page.getByRole("button", { name: new RegExp(created.name) }),
    ).toBeVisible({ timeout: 5_000 });
  });
});
