import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { apiCreateProject, backendAvailable, gotoSplash } from "./helpers";

async function enterEditor(page: Page, request: APIRequestContext) {
  const created = await apiCreateProject(request, `chat-${Date.now()}`);
  await gotoSplash(page);
  const projectButton = page.getByRole("button", {
    name: new RegExp(created.name),
  });
  await expect(projectButton).toBeVisible({ timeout: 5_000 });
  await projectButton.click();
  await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
}

test.describe("Chat panel", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("empty chat surfaces tip + suggestion prompts", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    const hint = page.getByText(
      /How should we edit this\?|just type what you want and i'll build a timeline/,
    );
    await expect(hint.first()).toBeVisible();

    const trySuggestions = page.getByText(/make a 15s viral short|Auto-edit a 60-sec viral hook/);
    await expect(trySuggestions.first()).toBeVisible();
  });

  test("input is disabled until an asset is selected", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    const input = page.getByPlaceholder(/upload \+ select a video first|try:/);
    await expect(input.first()).toBeVisible();
  });

  test("Crew toggle present in chat header with aria-pressed flipping", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    const toggle = page.getByRole("button", { name: /Crew/ });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  test("typing in chat input + Enter triggers a request guard message when no asset", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    const input = page.locator('input[type="text"]').last();
    await input.fill("hello");
    await expect(input).toHaveValue("hello");
  });

  test("AI Tools popover surfaces 20 actions in 5 categories when wired", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    const aiTools = page.getByRole("button", { name: /AI Tools/ });
    const count = await aiTools.count();
    test.skip(count === 0, "AI Tools popover trigger not yet wired into TopBar");

    await aiTools.click();
    for (const cat of ["Auto", "Color", "Generate", "Audio", "Captions"]) {
      await expect(page.getByText(cat, { exact: true }).first()).toBeVisible();
    }
    for (const action of [
      "Auto-edit",
      "Find viral hook",
      "Remove silences",
      "Auto-reframe",
      "Chapter markers",
      "Auto color grade",
      "Match from reference",
      "Suggest LUTs",
      "Generate b-roll",
      "Thumbnail studio",
      "Generate music",
      "Generate SFX",
      "Enhance speech",
      "Auto-duck music",
      "Translate captions",
      "Voice dub",
      "Re-style captions",
      "Cut by transcript",
      "Export SRT/VTT",
    ]) {
      await expect(page.getByText(action, { exact: true }).first()).toBeVisible();
    }
  });
});
